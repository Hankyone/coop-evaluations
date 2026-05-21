from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from .models import Evaluation


class RelationshipAccessTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_demo', verbosity=0)

    def login(self, username):
        self.assertTrue(self.client.login(username=username, password='password123'))

    def test_vp_can_see_export_queue_and_assignment_screen(self):
        self.login('vp')
        evaluation = Evaluation.objects.get(work_term__student__full_name='Alex Chen', kind=Evaluation.Kind.FINAL)

        self.assertEqual(self.client.get(reverse('export_queue')).status_code, 200)
        self.assertEqual(self.client.get(reverse('export_detail', args=[evaluation.pk])).status_code, 200)
        response = self.client.get(reverse('export_json', args=[evaluation.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/json')
        self.assertIn('one.json', response['Content-Disposition'])
        self.assertEqual(response.json()['student']['name'], 'Alex Chen')
        self.assertEqual(self.client.get(reverse('workterm_edit', args=[evaluation.work_term_id])).status_code, 200)
        self.assertEqual(self.client.get(reverse('workterm_create')).status_code, 200)

    def test_manager_can_operate_only_assigned_students(self):
        self.login('manager')
        own_evaluation = Evaluation.objects.get(work_term__student__full_name='Alex Chen', kind=Evaluation.Kind.FINAL)
        other_evaluation = Evaluation.objects.get(work_term__student__full_name='Jordan Lee', kind=Evaluation.Kind.FINAL)

        self.assertEqual(self.client.get(reverse('final_evaluation', args=[own_evaluation.pk])).status_code, 200)
        self.assertEqual(self.client.get(reverse('evaluation_detail', args=[other_evaluation.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse('export_queue')).status_code, 403)

    def test_unassigned_manager_cannot_view_or_edit_another_managers_student(self):
        self.login('manager2')
        evaluation = Evaluation.objects.get(work_term__student__full_name='Alex Chen', kind=Evaluation.Kind.FINAL)

        self.assertEqual(self.client.get(reverse('evaluation_detail', args=[evaluation.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse('final_evaluation', args=[evaluation.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse('export_detail', args=[evaluation.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse('export_json', args=[evaluation.pk])).status_code, 404)
