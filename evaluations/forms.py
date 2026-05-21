from django import forms

from .catalog import COMPETENCIES, FUTURE_READY_AREAS, RATING_CHOICES
from .models import Evaluation, WorkTerm


class WorkTermAssignmentForm(forms.ModelForm):
    class Meta:
        model = WorkTerm
        fields = ['student', 'season', 'year', 'organization', 'job_title', 'team', 'primary_manager']


class FinalEvaluationForm(forms.ModelForm):
    strengths = forms.MultipleChoiceField(
        choices=[(area, area) for area in FUTURE_READY_AREAS],
        required=False,
        widget=forms.CheckboxSelectMultiple,
    )
    development_areas = forms.MultipleChoiceField(
        choices=[(area, area) for area in FUTURE_READY_AREAS],
        required=False,
        widget=forms.CheckboxSelectMultiple,
    )

    class Meta:
        model = Evaluation
        fields = [
            'overall_rating',
            'strengths',
            'strength_comments',
            'development_areas',
            'development_comments',
            'supervisor_comments',
            'supervisor_recommendations',
            'reviewed_with_student',
            'student_comments',
            'wants_student_return',
            'offered_reemployment',
            'student_response',
            'return_work_term_dates',
        ]
        widgets = {
            'strength_comments': forms.Textarea(attrs={'rows': 4}),
            'development_comments': forms.Textarea(attrs={'rows': 4}),
            'supervisor_comments': forms.Textarea(attrs={'rows': 6}),
            'supervisor_recommendations': forms.Textarea(attrs={'rows': 4}),
            'student_comments': forms.Textarea(attrs={'rows': 4}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['wants_student_return'].widget = forms.Select(
            choices=[('', 'Not answered'), ('Yes', 'Yes'), ('No', 'No'), ('Not Applicable', 'Not Applicable')]
        )
        self.fields['offered_reemployment'].widget = forms.Select(
            choices=[('', 'Not answered'), ('Yes', 'Yes'), ('No', 'No'), ('To be determined', 'To be determined')]
        )
        self.fields['student_response'].widget = forms.Select(
            choices=[('', 'Not answered'), ('Accepted', 'Accepted'), ('Declined', 'Declined'), ('Is Undecided', 'Is Undecided')]
        )
        for key, label, group in COMPETENCIES:
            self.fields[f'final_rating_{key}'] = forms.ChoiceField(
                label=label,
                choices=RATING_CHOICES,
                required=False,
                help_text=group,
            )

    def clean(self):
        cleaned = super().clean()
        if cleaned.get('overall_rating') == Evaluation.OverallRating.OUTSTANDING and not cleaned.get('supervisor_comments'):
            self.add_error('supervisor_comments', 'Outstanding ratings require written comments.')
        return cleaned
