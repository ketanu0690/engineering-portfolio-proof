# ASP.NET Core Payment Events

A local ASP.NET Core 10 sandbox for testing repeated, signed payment events. The order and its accepted event records share one file-backed state snapshot. Every update within this demo process is serialized, and state is replaced together using a staged file. The demo supports a single running process against each state file.

## Run

Use the .NET 10 SDK and run `dotnet run` from this directory. Visit http://127.0.0.1:5099. Click **Deliver sample event**, then **Retry same event**. The order updates once. Stop and restart the process with the same state path and deliver the fixture again. The process identifier changes, the order stays paid, and the update count remains one.

The fixture sender and `POST /api/webhooks` share the processing code. State defaults to `data/payment-demo.json` in the working directory. Set `PAYMENT_DEMO_STATE` to an unused path to start with a fresh order. Keep this synthetic demo on localhost. `PAYMENT_DEMO_SECRET` optionally overrides the synthetic signing key for local tests.

The accompanying video records a real process restart. Production processing would use a shared transactional database and test credentials from the actual merchant integration.
