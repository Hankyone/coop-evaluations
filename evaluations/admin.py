from django.contrib import admin

from .models import ActivityLog, CompetencyRating, Evaluation, Student, WorkTerm


admin.site.register(Student)
admin.site.register(WorkTerm)
admin.site.register(Evaluation)
admin.site.register(CompetencyRating)
admin.site.register(ActivityLog)

# Register your models here.
