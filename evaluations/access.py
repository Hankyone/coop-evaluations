from .models import Evaluation, WorkTerm


def is_admin_user(user):
    return user.is_authenticated and (
        user.is_superuser
        or user.groups.filter(name__in=['Admins', 'VPs']).exists()
        or user.has_perm('evaluations.view_all_workterms')
    )


def is_vp_user(user):
    return user.is_authenticated and (
        user.is_superuser
        or user.groups.filter(name='VPs').exists()
        or user.has_perm('evaluations.manage_workterm_assignments')
    )


def visible_workterms(user):
    qs = WorkTerm.objects.select_related('student', 'primary_manager').prefetch_related('evaluations')
    if is_admin_user(user):
        return qs
    return qs.filter(primary_manager=user)


def visible_evaluations(user):
    qs = Evaluation.objects.select_related('work_term__student', 'work_term__primary_manager').prefetch_related(
        'ratings',
    )
    if is_admin_user(user):
        return qs
    return qs.filter(work_term__primary_manager=user)


def can_view_evaluation(user, evaluation):
    return is_admin_user(user) or evaluation.work_term.is_manager(user)


def can_edit_final(user, evaluation):
    return is_admin_user(user) or evaluation.work_term.is_manager(user)


def can_mark_ready(user, evaluation):
    return can_edit_final(user, evaluation)


def can_export(user, evaluation):
    return is_admin_user(user) and user.has_perm('evaluations.export_evaluation')
