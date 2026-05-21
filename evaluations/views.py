from collections import defaultdict

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone

from .access import can_edit_final, can_export, can_mark_ready, can_view_evaluation, is_vp_user, visible_evaluations, visible_workterms
from .catalog import COMPETENCIES, COMPETENCY_BY_KEY
from .forms import FinalEvaluationForm, WorkTermAssignmentForm
from .models import ActivityLog, CompetencyRating, Evaluation, WorkTerm


def grouped_competencies():
    groups = defaultdict(list)
    for key, label, group in COMPETENCIES:
        groups[group].append((key, label))
    return dict(groups)


def rating_display(rating):
    if not rating:
        return 'Not rated'
    if rating.not_observed:
        return 'Not observed'
    return str(rating.rating) if rating.rating else 'Not rated'


def serialized_evaluation(evaluation):
    ratings = {rating.competency_key: rating for rating in evaluation.ratings.all()}
    return {
        'student': {
            'name': evaluation.work_term.student.full_name,
            'uw_id': evaluation.work_term.student.uw_id,
            'email': evaluation.work_term.student.email,
        },
        'work_term': {
            'season': evaluation.work_term.get_season_display(),
            'year': evaluation.work_term.year,
            'organization': evaluation.work_term.organization,
            'job_title': evaluation.work_term.job_title,
            'team': evaluation.work_term.team,
            'manager': evaluation.work_term.primary_manager.get_full_name() or evaluation.work_term.primary_manager.username,
        },
        'evaluation': {
            'kind': evaluation.get_kind_display(),
            'status': evaluation.get_status_display(),
            'overall_rating': evaluation.get_overall_rating_display(),
            'strengths': evaluation.strengths,
            'strength_comments': evaluation.strength_comments,
            'development_areas': evaluation.development_areas,
            'development_comments': evaluation.development_comments,
            'supervisor_comments': evaluation.supervisor_comments,
            'supervisor_recommendations': evaluation.supervisor_recommendations,
            'reviewed_with_student': evaluation.reviewed_with_student,
            'student_comments': evaluation.student_comments,
            'return_next_term': evaluation.wants_student_return,
            'offered_reemployment': evaluation.offered_reemployment,
            'student_response': evaluation.student_response,
            'return_work_term_dates': evaluation.return_work_term_dates,
            'ready_at': evaluation.ready_at.isoformat() if evaluation.ready_at else None,
            'exported_at': evaluation.exported_at.isoformat() if evaluation.exported_at else None,
        },
        'competency_ratings': [
            {
                'key': key,
                'label': label,
                'group': group,
                'value': rating_display(ratings.get(key)),
            }
            for key, label, group in COMPETENCIES
        ],
    }


@login_required
def dashboard(request):
    evaluations = visible_evaluations(request.user)
    workterms = visible_workterms(request.user)
    context = {
        'workterms': workterms,
        'evaluations': evaluations,
        'ready_count': evaluations.filter(status=Evaluation.Status.READY_FOR_ADMIN).count(),
        'open_count': evaluations.exclude(status__in=[Evaluation.Status.READY_FOR_ADMIN, Evaluation.Status.EXPORTED]).count(),
        'is_vp': is_vp_user(request.user),
    }
    return render(request, 'evaluations/dashboard.html', context)


@login_required
def workterm_detail(request, pk):
    workterm = get_object_or_404(visible_workterms(request.user), pk=pk)
    return render(request, 'evaluations/workterm_detail.html', {'workterm': workterm, 'is_vp': is_vp_user(request.user)})


@login_required
def workterm_create(request):
    if not is_vp_user(request.user):
        raise PermissionDenied
    form = WorkTermAssignmentForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        workterm = form.save()
        for kind in [Evaluation.Kind.MIDTERM, Evaluation.Kind.FINAL]:
            evaluation = Evaluation.objects.create(work_term=workterm, kind=kind)
            ActivityLog.objects.create(evaluation=evaluation, actor=request.user, action='VP created work term evaluation')
        messages.success(request, 'Work term created with midterm and final evaluations.')
        return redirect(workterm)
    return render(request, 'evaluations/workterm_form.html', {'form': form, 'workterm': None})


@login_required
def workterm_edit(request, pk):
    if not is_vp_user(request.user):
        raise PermissionDenied
    workterm = get_object_or_404(WorkTerm, pk=pk)
    form = WorkTermAssignmentForm(request.POST or None, instance=workterm)
    if request.method == 'POST' and form.is_valid():
        form.save()
        for evaluation in workterm.evaluations.all():
            ActivityLog.objects.create(evaluation=evaluation, actor=request.user, action='VP updated manager assignment')
        messages.success(request, 'Assignment updated.')
        return redirect(workterm)
    return render(request, 'evaluations/workterm_form.html', {'form': form, 'workterm': workterm})


@login_required
def evaluation_detail(request, pk):
    evaluation = get_object_or_404(visible_evaluations(request.user), pk=pk)
    if not can_view_evaluation(request.user, evaluation):
        raise PermissionDenied
    ratings = {rating.competency_key: rating for rating in evaluation.ratings.all()}
    return render(
        request,
        'evaluations/evaluation_detail.html',
        {
            'evaluation': evaluation,
            'ratings': ratings,
            'competency_lookup': COMPETENCY_BY_KEY,
            'can_edit_final': can_edit_final(request.user, evaluation),
            'can_export': can_export(request.user, evaluation),
        },
    )


@login_required
def final_evaluation(request, pk):
    evaluation = get_object_or_404(visible_evaluations(request.user), pk=pk)
    if not can_edit_final(request.user, evaluation):
        raise PermissionDenied

    initial = {}
    for rating in evaluation.ratings.all():
        initial[f'final_rating_{rating.competency_key}'] = 'not_observed' if rating.not_observed else str(rating.rating or '')
    form = FinalEvaluationForm(request.POST or None, instance=evaluation, initial=initial)
    if request.method == 'POST' and form.is_valid():
        evaluation = form.save()
        for key, _, _ in COMPETENCIES:
            value = form.cleaned_data.get(f'final_rating_{key}', '')
            rating, _ = CompetencyRating.objects.get_or_create(evaluation=evaluation, competency_key=key)
            rating.not_observed = value == 'not_observed'
            rating.rating = None if value in ['', 'not_observed'] else int(value)
            rating.save()
        if request.POST.get('action') == 'ready':
            if not can_mark_ready(request.user, evaluation):
                raise PermissionDenied
            evaluation.status = Evaluation.Status.READY_FOR_ADMIN
            evaluation.ready_at = timezone.now()
            evaluation.save(update_fields=['status', 'ready_at', 'updated_at'])
            ActivityLog.objects.create(evaluation=evaluation, actor=request.user, action='Manager submitted evaluation for VP review')
            messages.success(request, 'Evaluation submitted for VP review.')
        else:
            if evaluation.status == Evaluation.Status.INPUT_OPEN:
                evaluation.status = Evaluation.Status.MANAGER_REVIEW
                evaluation.save(update_fields=['status', 'updated_at'])
            ActivityLog.objects.create(evaluation=evaluation, actor=request.user, action='Manager saved final evaluation draft')
            messages.success(request, 'Final evaluation saved.')
        return redirect(evaluation)
    return render(
        request,
        'evaluations/final_evaluation.html',
        {
            'evaluation': evaluation,
            'form': form,
            'groups': grouped_competencies(),
        },
    )


@login_required
def export_queue(request):
    if not is_vp_user(request.user):
        raise PermissionDenied
    evaluations = visible_evaluations(request.user).filter(status__in=[Evaluation.Status.READY_FOR_ADMIN, Evaluation.Status.EXPORTED])
    return render(request, 'evaluations/export_queue.html', {'evaluations': evaluations})


@login_required
def export_detail(request, pk):
    evaluation = get_object_or_404(visible_evaluations(request.user), pk=pk)
    if not can_export(request.user, evaluation):
        raise PermissionDenied
    if request.method == 'POST':
        evaluation.status = Evaluation.Status.EXPORTED
        evaluation.exported_at = timezone.now()
        evaluation.exported_by = request.user
        evaluation.save(update_fields=['status', 'exported_at', 'exported_by', 'updated_at'])
        ActivityLog.objects.create(evaluation=evaluation, actor=request.user, action='VP reviewed and marked evaluation exported to UW')
        messages.success(request, 'Evaluation reviewed and marked exported.')
        return redirect('export_queue')
    ratings = {rating.competency_key: rating for rating in evaluation.ratings.all()}
    rating_groups = []
    for group, items in grouped_competencies().items():
        rating_groups.append({
            'name': group,
            'items': [(key, label, rating_display(ratings.get(key))) for key, label in items],
        })
    return render(
        request,
        'evaluations/export_detail.html',
        {'evaluation': evaluation, 'ratings': ratings, 'rating_groups': rating_groups},
    )


@login_required
def export_json(request, pk):
    evaluation = get_object_or_404(visible_evaluations(request.user), pk=pk)
    if not can_export(request.user, evaluation):
        raise PermissionDenied
    response = JsonResponse(serialized_evaluation(evaluation), json_dumps_params={'indent': 2})
    response['Content-Disposition'] = f'attachment; filename="evaluation-{evaluation.pk}.one.json"'
    return response
