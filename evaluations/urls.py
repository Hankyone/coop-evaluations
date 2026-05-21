from django.urls import path

from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('workterms/new/', views.workterm_create, name='workterm_create'),
    path('workterms/<int:pk>/', views.workterm_detail, name='workterm_detail'),
    path('workterms/<int:pk>/assignments/', views.workterm_edit, name='workterm_edit'),
    path('evaluations/<int:pk>/', views.evaluation_detail, name='evaluation_detail'),
    path('evaluations/<int:pk>/final/', views.final_evaluation, name='final_evaluation'),
    path('exports/', views.export_queue, name='export_queue'),
    path('exports/<int:pk>/', views.export_detail, name='export_detail'),
    path('exports/<int:pk>/one.json', views.export_json, name='export_json'),
]
