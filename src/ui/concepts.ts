import type { ConceptBridge } from '../core/lesson'

export const categories = ['All', 'Routing', 'Middleware', 'Data', 'Errors', 'Async', 'Rendering'] as const
export type Category = typeof categories[number]

interface Concept extends ConceptBridge {
  title: string
  category: Exclude<Category, 'All'>
  python: string
  javascript: string
}

export const concepts: readonly Concept[] = [
  {
    title: 'Routing and path parameters',
    category: 'Routing',
    django: 'path() captures name as a keyword argument.',
    express: 'app.get() puts name on req.params.',
    python: 'path("hello/<str:name>/", HelloView.as_view())',
    javascript: "app.get('/hello/:name/', hello)",
    explanation: 'For /hello/Ada/, Django passes name="Ada" to get(). In Express, read req.params.name inside hello. The route also selects the HTTP method.',
  },
  {
    title: 'Class-based views (CBVs) and route handlers',
    category: 'Routing',
    django: 'View.dispatch() selects get() for GET requests.',
    express: 'Register the handler directly for GET.',
    python: `class HelloView(View):
    def get(self, request, name):
        return JsonResponse({"hello": name})`,
    javascript: `function hello(req, res) {
  res.json({ hello: req.params.name })
}`,
    explanation: 'Think of hello as the body of your get() method. Move shared checks from a dispatch() override into middleware that runs before hello.',
  },
  {
    title: 'Middleware order',
    category: 'Middleware',
    django: 'Wrap the next layer with get_response().',
    express: 'Pass control to the next handler with next().',
    python: `def middleware(request):
    request.region = "eu"
    return get_response(request)`,
    javascript: `app.use((req, res, next) => {
  req.region = 'eu'
  next()
})`,
    explanation: 'Django gives you a response on the way back out. Express next() hands off control without returning a completed response. Set request fields before calling it.',
  },
  {
    title: 'Authentication guards',
    category: 'Middleware',
    django: 'LoginRequiredMixin guards the view.',
    express: 'Place a guard before the profile handler.',
    python: `class ProfileView(LoginRequiredMixin, View):
    def get(self, request):
        return show_profile(request)`,
    javascript: `function requireLogin(req, res, next) {
  if (!req.user) return res.redirect('/login')
  next()
}
app.get('/profile', requireLogin, profile)`,
    explanation: 'Authentication middleware must set req.user before this guard runs. The guard either redirects and returns or calls next() to run profile.',
  },
  {
    title: 'Request and response objects',
    category: 'Data',
    django: 'Read HttpRequest.GET and return a JsonResponse.',
    express: 'Read req.query and send JSON through res.',
    python: `term = request.GET.get("q")
return JsonResponse({"term": term})`,
    javascript: `const term = req.query.q ?? null
res.json({ term })`,
    explanation: 'Express passes both objects into the handler. res.json() sends the response. A return statement alone only exits the function. Validate query values before using them.',
  },
  {
    title: 'JSON body parsing',
    category: 'Data',
    django: 'Decode the raw bytes in request.body.',
    express: 'Mount express.json() before the POST route.',
    python: `import json
payload = json.loads(request.body)`,
    javascript: `app.use(express.json())
app.post('/items', createItem)`,
    explanation: 'For application/json, the parser puts decoded data on req.body before createItem runs. Check its shape before reading fields. Parsing alone cannot validate a payload.',
  },
  {
    title: 'ORM queries and service layers',
    category: 'Data',
    django: 'Ask the model manager for one record.',
    express: 'Call a query function provided by your app.',
    python: 'book = Book.objects.get(pk=pk)',
    javascript: 'const book = await books.findById(id)',
    explanation: 'Express leaves database access to your chosen library. Django get() raises DoesNotExist for a missing row. Decide whether your service throws or returns null, then handle that case.',
  },
  {
    title: 'Error handling',
    category: 'Errors',
    django: 'Raise Http404 to signal a missing resource.',
    express: 'Forward an error to four-argument middleware.',
    python: `if book is None:
    raise Http404("Book missing")`,
    javascript: `// Inside the route
if (!book) return next(new MissingBook())

// Registered after the routes
app.use((err, req, res, next) => {
  if (!(err instanceof MissingBook)) return next(err)
  res.status(404).send('Book missing')
})`,
    explanation: 'MissingBook is an application-defined error. Express 5 also forwards rejected handler promises to error middleware. Keep all four parameters so Express recognizes the handler.',
  },
  {
    title: 'Async execution',
    category: 'Async',
    django: 'Declare the HTTP method handler with async def.',
    express: 'Use an async callback for the route.',
    python: `async def get(self, request):
    data = await load_report()
    return JsonResponse(data)`,
    javascript: `app.get('/report', async (req, res) => {
  const data = await loadReport()
  res.json(data)
})`,
    explanation: 'While a promise is pending, await lets Node.js run other callbacks. CPU-heavy JavaScript still blocks the event loop inside an async handler.',
  },
  {
    title: 'Background tasks',
    category: 'Async',
    django: 'Enqueue a task through the configured backend.',
    express: 'Submit a job through your queue client.',
    python: 'send_receipt.enqueue(order_id)',
    javascript: "await jobs.add('sendReceipt', { orderId })",
    explanation: 'Django’s default ImmediateBackend runs tasks inline. For deferred work, configure a queue and worker. Here jobs is your queue client. Once it accepts the job, the handler can respond while the worker handles delivery.',
  },
  {
    title: 'Rendering templates',
    category: 'Rendering',
    django: 'Return the response built by render().',
    express: 'Pass local variables to res.render().',
    python: 'return render(request, "home.html", {"name": name})',
    javascript: "res.render('home', { name })",
    explanation: 'With a view engine configured, Express resolves the template and sends the rendered HTML. The locals object plays the role of your Django template context.',
  },
  {
    title: 'Serving static files',
    category: 'Rendering',
    django: 'Set the URL prefix for staticfiles.',
    express: 'Mount a directory at a URL prefix.',
    python: 'STATIC_URL = "/static/"',
    javascript: "app.use('/static', express.static('public'))",
    explanation: 'Django’s runserver can serve assets with staticfiles and DEBUG enabled. In Express the middleware maps /static/site.css to public/site.css. The URL prefix and disk directory can differ.',
  },
]

export function filterConcepts(query: string, category: Category) {
  const terms = query.toLowerCase().trim().split(/\s+/)
  return concepts.filter(concept => {
    if (category !== 'All' && concept.category !== category) return false
    const text = Object.values(concept).join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })
}
