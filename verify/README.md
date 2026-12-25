# StackBridge runtime checks

Run these commands from the repository root. Both suites exercise all eight lessons
separately from the static Vite build.

## Express 5.3.0

Use Node.js 26 and npm. The tests listen on temporary loopback ports.

```sh
cd verify/express
npm ci
npm test
cd ../..
```

Lesson 02 checks the published 400 response for a missing X-Region and a separate
401 variant. Lessons 07 and 08 use illustrative JavaScript services. The tests
count service calls and check ownership without connecting Express to a database.

## Django 6.1.4

Use Python 3.12+ with venv and SQLite. The test client runs in process and the
database exists only in memory.

```sh
python3 -m venv /tmp/stackbridge-verify
/tmp/stackbridge-verify/bin/python -m pip install -r verify/django/requirements.txt
/tmp/stackbridge-verify/bin/python verify/django/lessons.py
```

Both suites passed locally with Node.js 26.14.0 and Python 3.14.4. Python 3.12
was unavailable locally. GitHub Actions runs the Django suite on 3.12.
