"""Run StackBridge's Django lessons against an in-memory SQLite database."""

import json
import unittest
from asyncio import to_thread
from pathlib import Path
from types import SimpleNamespace

import django
from django.conf import settings
from django.core.exceptions import FieldFetchBlocked
from django.db import connection, models
from django.db.models.signals import post_delete, pre_delete
from django.http import HttpResponse, JsonResponse
from django.test import Client, SimpleTestCase, TestCase, override_settings
from django.urls import path
from django.views import View

settings.configure(
    SECRET_KEY="local-tests-only",
    ALLOWED_HOSTS=["testserver"],
    ROOT_URLCONF=__name__,
    INSTALLED_APPS=[__name__],
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
)
django.setup()


class Author(models.Model):
    name = models.CharField(max_length=50)


class Book(models.Model):
    author = models.ForeignKey(Author, on_delete=models.CASCADE)


class Project(models.Model):
    owner_id = models.IntegerField()


class Task(models.Model):
    project = models.ForeignKey(Project, on_delete=models.DB_CASCADE)


class HelloView(View):
    def get(self, request, name):
        return JsonResponse({"greeting": f"Hello, {name}!"})


def read_region(get_response):
    def middleware(request):
        request.calls = ["readRegion"]
        request.region = request.headers.get("X-Region")
        return get_response(request)
    return middleware


def require_region(get_response):
    def middleware(request):
        request.calls.append("requireRegion")
        if not request.region:
            return JsonResponse({"error": "Region required"}, status=400)
        return get_response(request)
    return middleware


def prices(request):
    request.calls.append("prices")
    return JsonResponse({"region": request.region})


class PreviewView(View):
    def post(self, request):
        try:
            data = json.loads(request.body)
        except ValueError:
            return JsonResponse({}, status=400)
        title = data.get("title") if isinstance(data, dict) else None
        if not isinstance(title, str):
            return JsonResponse({"error": "Expected a title"}, status=422)
        return JsonResponse({"title": title.strip()})


class SearchView(View):
    def get(self, request):
        query = request.GET
        return JsonResponse({
            "tags": query.getlist("tag"),
            "order": query.get("sort[by]", "date").lower(),
        })


class ReportView(View):
    async def get(self, request):
        try:
            text = await to_thread(Path(__file__).with_name("daily.txt").read_text)
        except FileNotFoundError:
            return JsonResponse({"error": "Report missing"}, status=404)
        return JsonResponse({"text": text})


async def uncaught(request):
    raise RuntimeError("unhandled")


class CreditsView(View):
    def get(self, request):
        rows = Book.objects.order_by("pk").fetch_mode(models.FETCH_PEERS)
        books = list(rows)
        return JsonResponse({"authors": [book.author.name for book in books]})


# Supply the already-resolved identity at the start of lesson 08.
def identity(get_response):
    def middleware(request):
        pk = request.META.get("TEST_USER_ID")
        request.user = SimpleNamespace(pk=pk, is_authenticated=pk is not None)
        return get_response(request)
    return middleware


class ProjectView(View):
    def delete(self, request, pk):
        if not request.user.is_authenticated:
            return HttpResponse(status=403)
        Project.objects.filter(pk=pk, owner_id=request.user.pk).delete()
        return HttpResponse(status=204)


def health(request):
    return HttpResponse("healthy")


def page(request, splat):
    return JsonResponse({"page": splat.lower()})


urlpatterns = [
    path("hello/<str:name>/", HelloView.as_view()),
    path("prices/", prices),
    path("preview/", PreviewView.as_view()),
    path("search/", SearchView.as_view()),
    path("report/", ReportView.as_view()),
    path("uncaught/", uncaught),
    path("credits/", CreditsView.as_view()),
    path("projects/<str:pk>/", ProjectView.as_view()),
    path("health", health),
    path("<path:splat>", page),
]


class FallbackFirst:
    urlpatterns = [path("<path:splat>", page), path("health", health)]


class RequestLessons(SimpleTestCase):
    def assert_json(self, response, status, body):
        self.assertEqual(response.status_code, status)
        self.assertEqual(response.json(), body)

    def test_01_parameter(self):
        response = self.client.get("/hello/Ada/")
        self.assertEqual(response.resolver_match.kwargs, {"name": "Ada"})
        self.assert_json(response, 200, {"greeting": "Hello, Ada!"})

    @override_settings(MIDDLEWARE=[f"{__name__}.read_region", f"{__name__}.require_region"])
    def test_02_middleware(self):
        denied = self.client.get("/prices/")
        self.assert_json(denied, 400, {"error": "Region required"})
        self.assertEqual(denied.wsgi_request.calls, ["readRegion", "requireRegion"])
        allowed = self.client.get("/prices/", headers={"X-Region": "EU"})
        self.assert_json(allowed, 200, {"region": "EU"})
        self.assertEqual(allowed.wsgi_request.calls, ["readRegion", "requireRegion", "prices"])

    def test_03_json_body(self):
        for data, status, body in [
            ("{", 400, {}),
            ({"title": 42}, 422, {"error": "Expected a title"}),
            ({"title": " Ada "}, 200, {"title": "Ada"}),
        ]:
            response = self.client.post("/preview/", data, content_type="application/json")
            self.assert_json(response, status, body)
            self.assertFalse(response.wsgi_request.POST)

    def test_04_query_string(self):
        response = self.client.get("/search/?tag=js&tag=py&sort%5Bby%5D=TITLE")
        self.assert_json(response, 200, {"tags": ["js", "py"], "order": "title"})
        query = response.wsgi_request.GET
        self.assertEqual(query.get("tag"), "py")
        self.assertEqual(query["sort[by]"], "TITLE")
        with self.assertRaises(AttributeError):
            query["tag"] = "new"

    def test_05_route_order(self):
        self.assertEqual(self.client.get("/health").content, b"healthy")
        response = self.client.get("/Guides/Intro")
        self.assertEqual(response.resolver_match.kwargs, {"splat": "Guides/Intro"})
        self.assert_json(response, 200, {"page": "guides/intro"})
        self.assertEqual(self.client.get("/").status_code, 404)
        with self.settings(ROOT_URLCONF=FallbackFirst):
            self.assert_json(self.client.get("/health"), 200, {"page": "health"})

    def test_06_async_errors(self):
        self.assert_json(self.client.get("/report/"), 404, {"error": "Report missing"})
        response = Client(raise_request_exception=False).get("/uncaught/")
        self.assertEqual(response.status_code, 500)
        self.assertIs(response.exc_info[0], RuntimeError)


class DatabaseLessons(TestCase):
    def test_07_fetch_modes(self):
        names = ["Ada", "Grace", "Lin"]
        for name in names:
            Book.objects.create(author=Author.objects.create(name=name))

        with self.assertNumQueries(0):
            rows = Book.objects.order_by("pk")
            peers = rows.fetch_mode(models.FETCH_PEERS)
        for queryset in (rows, rows.fetch_mode(models.FETCH_ONE)):
            with self.assertNumQueries(1 + len(names)):
                books = list(queryset)
                self.assertEqual([book.author.name for book in books], names)
        with self.assertNumQueries(1):
            books = list(peers)
        with self.assertNumQueries(1):
            self.assertEqual(books[0].author.name, "Ada")
        with self.assertNumQueries(0):
            self.assertEqual([book.author.name for book in books], names)
        with self.assertNumQueries(2):
            response = self.client.get("/credits/")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), {"authors": names})
        with self.assertNumQueries(1):
            blocked = list(rows.fetch_mode(models.FETCH_RAISE))
        with self.assertNumQueries(0), self.assertRaises(FieldFetchBlocked):
            blocked[0].author

    @override_settings(MIDDLEWARE=[f"{__name__}.identity"])
    def test_08_owned_delete(self):
        project = Project.objects.create(pk=7, owner_id=12)
        Task.objects.bulk_create([Task(project=project), Task(project=project)])
        events = []

        def record(signal, **kwargs):
            events.append(signal)

        for signal in (pre_delete, post_delete):
            signal.connect(record, sender=Task)
            self.addCleanup(signal.disconnect, record, sender=Task)

        with self.assertNumQueries(0):
            self.assertEqual(self.client.delete("/projects/7/").status_code, 403)
        for user_id in (13, 12):
            with self.assertNumQueries(1) as queries:
                response = self.client.delete("/projects/7/", TEST_USER_ID=user_id)
            self.assertTrue(queries[0]["sql"].startswith("DELETE "))
            self.assertEqual(response.status_code, 204)
            self.assertEqual(response.content, b"")
            self.assertEqual(Project.objects.count(), 0 if user_id == 12 else 1)
            self.assertEqual(Task.objects.count(), 0 if user_id == 12 else 2)
            self.assertEqual(events, [])

        # A direct ORM delete confirms both receivers are live.
        Task.objects.create(project=Project.objects.create(owner_id=12)).delete()
        self.assertEqual(events, [pre_delete, post_delete])


if __name__ == "__main__":
    with connection.schema_editor() as editor:
        for model in (Author, Book, Project, Task):
            editor.create_model(model)
    unittest.main(verbosity=2)
