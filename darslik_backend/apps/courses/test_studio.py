from rest_framework.test import APITestCase

from apps.users.models import User

from .models import Course, Enrollment, LessonProgress, Module, Lesson


def make(name, role, **extra):
    return User.objects.create_user(username=name, email=f'{name}@example.test', password='x-Test-pass-1',
                                    first_name=name, role=role, **extra)


QUESTIONS = [
    {'kind': 'single', 'text': 'q1', 'options': [{'text': 'a', 'is_correct': True}, {'text': 'b'}]},
    {'kind': 'multiple', 'text': 'q2', 'options': [{'text': 'a', 'is_correct': True}, {'text': 'b', 'is_correct': True}, {'text': 'c'}]},
    {'kind': 'short', 'text': 'q3', 'options': [{'text': "o'zbek"}]},
    {'kind': 'order', 'text': 'q4', 'options': [{'text': '1'}, {'text': '2'}, {'text': '3'}]},
]


class StudioTests(APITestCase):
    def setUp(self):
        self.teacher = make('ustoz', 'teacher', is_verified=True)
        self.other = make('boshqa', 'teacher', is_verified=True)
        self.student = make('talaba', 'student')
        course = Course.objects.create(teacher=self.teacher, title='Kurs', description='d')
        self.lesson = Lesson.objects.create(module=Module.objects.create(course=course, title='m', order=1),
                                            title='d', order=1)
        Enrollment.objects.create(student=self.student, course=course)

    def save(self, user=None, **extra):
        self.client.force_authenticate(user or self.teacher)
        return self.client.put(f'/api/v1/courses/studio/lessons/{self.lesson.pk}/',
                               {'title': 'Dars', 'questions': QUESTIONS, **extra}, format='json')

    def test_only_owner_edits_and_bad_links_are_refused(self):
        self.assertEqual(self.save(self.other).status_code, 404)
        bad = [{'type': 'button', 'text': 'x', 'url': 'javascript:alert(1)'}]
        self.assertEqual(self.save(blocks=bad).status_code, 400)

    def test_answers_are_hidden_and_graded_on_the_server(self):
        self.assertEqual(self.save(max_attempts=2).status_code, 200)
        self.client.force_authenticate(self.student)
        for url in (f'/api/v1/courses/learn/lessons/{self.lesson.pk}/', f'/api/v1/courses/lessons/{self.lesson.pk}/'):
            body = self.client.get(url).content.decode()
            self.assertNotIn('is_correct', body)
            self.assertNotIn('zbek', body)
        single, multiple, short, order = self.lesson.questions.all()
        ids = lambda q, texts: [q.options.get(text=t).pk for t in texts]
        answers = {single.pk: ids(single, 'a')[0], multiple.pk: ids(multiple, 'ab'),
                   short.pk: ' O‘ZBEK ', order.pk: ids(order, '123')}
        submit = f'/api/v1/courses/lessons/{self.lesson.pk}/quiz/submit/'
        wrong = self.client.post(submit, {'answers': {order.pk: ids(order, '321')}}, format='json')
        self.assertEqual(wrong.data['data']['score'], 0)
        right = self.client.post(submit, {'answers': answers}, format='json')
        self.assertEqual(right.data['data']['score'], 100)
        self.assertTrue(LessonProgress.objects.get().is_completed)
        self.assertEqual(self.client.post(submit, {'answers': answers}, format='json').status_code, 400)
