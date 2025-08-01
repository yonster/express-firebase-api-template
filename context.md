As an initial test run of creating an AI-based web application, we're going to create a sample app. It needs to use the same general architecture of the final app (more copmletely describted in the Onboarding Guide, which you should reference), in the end, but for now we want: 
- Basic React App
- Open-AI API-based Chatbot component
- Ability to upload, view, edit, and remove context docs (RAG) for the chatbot. Text & other content should be accessible, and either the documents themselves or a reference to them should be stored in a backend dB: Eventually persistence via the Cloud Storage: Firebase & S3... later. See below
- At some point we'll add user preferences, history, etc, also using that dB to augment the OpenAI API capabilities.
- The goal here is to use the core stack of React, Vite, and Tailwind, Express, plus OpenAI APIs. Refer to the Onboarding Guide for version details, etc.

We also want to determine if we have additional recommendations/fixes/adjustments to the basic stack, based on our experience in building this app.

## What's next
After we have this app running locally, we'll team up with Melvin, our devOps guy, to test out hosting & the CI/CD pipeline at GCP and possibly AWS. We'll want versioning via GIT, too, and appropriate production-level security over time.