from django.conf import settings
from django.db import models
from django.urls import reverse


class Student(models.Model):
    full_name = models.CharField(max_length=160)
    uw_id = models.CharField('UW ID', max_length=40, blank=True)
    email = models.EmailField(blank=True)

    class Meta:
        ordering = ['full_name']

    def __str__(self):
        return self.full_name


class WorkTerm(models.Model):
    class Season(models.TextChoices):
        WINTER = 'winter', 'Winter'
        SPRING = 'spring', 'Spring'
        FALL = 'fall', 'Fall'

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='work_terms')
    season = models.CharField(max_length=12, choices=Season.choices)
    year = models.PositiveIntegerField()
    organization = models.CharField(max_length=180, default='Internal')
    job_title = models.CharField(max_length=180)
    team = models.CharField(max_length=120, blank=True)
    primary_manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='managed_work_terms',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['student__full_name']
        permissions = [
            ('manage_workterm_assignments', 'Can manage work term assignments'),
        ]

    def __str__(self):
        return f'{self.student} - {self.get_season_display()} {self.year}'

    def get_absolute_url(self):
        return reverse('workterm_detail', args=[self.pk])

    def is_manager(self, user):
        return user.is_authenticated and self.primary_manager_id == user.id

    def visible_to(self, user):
        return (
            user.is_superuser
            or user.has_perm('evaluations.view_all_workterms')
            or self.is_manager(user)
        )


class Evaluation(models.Model):
    class Kind(models.TextChoices):
        MIDTERM = 'midterm', 'Midterm'
        FINAL = 'final', 'Final'

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        INPUT_OPEN = 'input_open', 'Input open'
        MANAGER_REVIEW = 'manager_review', 'Manager review'
        READY_FOR_ADMIN = 'ready_for_admin', 'Ready for VP review'
        EXPORTED = 'exported', 'Exported'

    class OverallRating(models.TextChoices):
        OUTSTANDING = 'outstanding', 'Outstanding Performance'
        EXCELLENT = 'excellent', 'Excellent Performance'
        VERY_GOOD = 'very_good', 'Very Good Performance'
        GOOD = 'good', 'Good Performance'
        SATISFACTORY = 'satisfactory', 'Satisfactory Performance'
        MARGINAL = 'marginal', 'Marginal Performance'
        UNSATISFACTORY = 'unsatisfactory', 'Unsatisfactory Performance'

    work_term = models.ForeignKey(WorkTerm, on_delete=models.CASCADE, related_name='evaluations')
    kind = models.CharField(max_length=12, choices=Kind.choices)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.INPUT_OPEN)
    overall_rating = models.CharField(max_length=24, choices=OverallRating.choices, blank=True)
    strengths = models.JSONField(default=list, blank=True)
    development_areas = models.JSONField(default=list, blank=True)
    strength_comments = models.TextField(blank=True)
    development_comments = models.TextField(blank=True)
    supervisor_comments = models.TextField(blank=True)
    supervisor_recommendations = models.TextField(blank=True)
    reviewed_with_student = models.BooleanField(default=False)
    student_comments = models.TextField(blank=True)
    wants_student_return = models.CharField(max_length=32, blank=True)
    offered_reemployment = models.CharField(max_length=32, blank=True)
    student_response = models.CharField(max_length=32, blank=True)
    return_work_term_dates = models.CharField(max_length=120, blank=True)
    ready_at = models.DateTimeField(null=True, blank=True)
    exported_at = models.DateTimeField(null=True, blank=True)
    exported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='exported_evaluations',
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['work_term__student__full_name', 'kind']
        constraints = [
            models.UniqueConstraint(fields=['work_term', 'kind'], name='unique_evaluation_per_kind'),
        ]
        permissions = [
            ('view_all_workterms', 'Can view all work terms'),
            ('mark_ready_for_admin', 'Can mark evaluations ready for admin'),
            ('export_evaluation', 'Can export evaluations'),
        ]

    def __str__(self):
        return f'{self.work_term} {self.get_kind_display()}'

    def get_absolute_url(self):
        return reverse('evaluation_detail', args=[self.pk])


class CompetencyRating(models.Model):
    class Rating(models.IntegerChoices):
        POOR = 1, '1 - Poor'
        DEVELOPING = 2, '2 - Developing'
        GOOD = 3, '3 - Good'
        STRONG = 4, '4 - Strong'

    evaluation = models.ForeignKey(Evaluation, on_delete=models.CASCADE, related_name='ratings')
    competency_key = models.CharField(max_length=80)
    rating = models.PositiveSmallIntegerField(choices=Rating.choices, null=True, blank=True)
    not_observed = models.BooleanField(default=False)

    class Meta:
        ordering = ['competency_key']
        constraints = [
            models.UniqueConstraint(fields=['evaluation', 'competency_key'], name='unique_final_rating_per_competency'),
        ]

    def __str__(self):
        return f'{self.evaluation}: {self.competency_key}'


class ActivityLog(models.Model):
    evaluation = models.ForeignKey(Evaluation, on_delete=models.CASCADE, related_name='activity')
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=120)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.action
