from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand

from evaluations.catalog import COMPETENCIES
from evaluations.models import ActivityLog, CompetencyRating, Evaluation, Student, WorkTerm


class Command(BaseCommand):
    help = 'Seed a small VP/manager demo workspace.'

    def handle(self, *args, **options):
        User = get_user_model()
        password = 'password123'

        vp_group, _ = Group.objects.get_or_create(name='VPs')
        manager_group, _ = Group.objects.get_or_create(name='Managers')

        vp_group.permissions.set(Permission.objects.filter(codename__in=[
            'view_student', 'add_student', 'change_student',
            'view_workterm', 'add_workterm', 'change_workterm', 'manage_workterm_assignments',
            'view_evaluation', 'change_evaluation', 'view_all_workterms',
            'mark_ready_for_admin', 'export_evaluation',
        ]))
        manager_group.permissions.set(Permission.objects.filter(codename__in=[
            'view_student', 'view_workterm', 'view_evaluation', 'change_evaluation',
            'mark_ready_for_admin',
        ]))

        users = {
            'vp': ('Priya', 'VP'),
            'manager': ('Morgan', 'Manager'),
            'manager2': ('Sam', 'Manager'),
        }
        created_users = {}
        for username, (first_name, last_name) in users.items():
            user, _ = User.objects.get_or_create(username=username, defaults={'first_name': first_name, 'last_name': last_name})
            user.first_name = first_name
            user.last_name = last_name
            user.set_password(password)
            user.save()
            created_users[username] = user

        created_users['vp'].groups.set([vp_group])
        created_users['manager'].groups.set([manager_group])
        created_users['manager2'].groups.set([manager_group])

        students = [
            ('Alex Chen', '20810001', 'Software Developer Intern', 'Platform'),
            ('Maya Patel', '20810002', 'Security Analyst Intern', 'Security'),
            ('Jordan Lee', '20810003', 'Product Operations Intern', 'Operations'),
        ]

        for index, (name, uw_id, title, team) in enumerate(students):
            student, _ = Student.objects.get_or_create(
                full_name=name,
                defaults={'uw_id': uw_id, 'email': f'{name.split()[0].lower()}@example.com'},
            )
            manager = created_users['manager'] if index < 2 else created_users['manager2']
            workterm, _ = WorkTerm.objects.get_or_create(
                student=student,
                season=WorkTerm.Season.WINTER,
                year=2026,
                defaults={
                    'organization': 'Internal',
                    'job_title': title,
                    'team': team,
                    'primary_manager': manager,
                },
            )
            workterm.primary_manager = manager
            workterm.job_title = title
            workterm.team = team
            workterm.save()
            for kind in [Evaluation.Kind.MIDTERM, Evaluation.Kind.FINAL]:
                evaluation, _ = Evaluation.objects.get_or_create(work_term=workterm, kind=kind)
                if name == 'Alex Chen' and kind == Evaluation.Kind.FINAL:
                    evaluation.status = Evaluation.Status.READY_FOR_ADMIN
                    evaluation.overall_rating = Evaluation.OverallRating.VERY_GOOD
                    evaluation.strengths = ['Technological agility', 'Critical thinking', 'Implementation']
                    evaluation.development_areas = ['Communication', 'Self-assessment', 'Lifelong learning and career development']
                    evaluation.strength_comments = 'Alex ramped quickly on the team workflow and delivered reliable implementation work.'
                    evaluation.development_comments = 'Alex should continue narrating tradeoffs earlier during larger tasks.'
                    evaluation.supervisor_comments = 'Alex met expectations across core delivery and exceeded expectations on technical execution in several assignments.'
                    evaluation.supervisor_recommendations = 'Continue giving Alex ownership of scoped implementation work with regular design review checkpoints.'
                    evaluation.reviewed_with_student = True
                    evaluation.wants_student_return = 'Yes'
                    evaluation.offered_reemployment = 'To be determined'
                    evaluation.student_response = 'Is Undecided'
                    evaluation.return_work_term_dates = 'To be determined'
                    evaluation.save()
                    for key, _, _ in COMPETENCIES:
                        CompetencyRating.objects.update_or_create(
                            evaluation=evaluation,
                            competency_key=key,
                            defaults={'rating': 3, 'not_observed': False},
                        )
                    ActivityLog.objects.get_or_create(evaluation=evaluation, actor=manager, action='Manager submitted evaluation for VP review')

        self.stdout.write(self.style.SUCCESS('Demo data ready. Users: vp, manager, manager2. Password: password123'))
