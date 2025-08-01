# Express API Skeleton

Skeleton for building scalable and testable APIs using [Express.js](https://express.js.com) and running on [Docker](https://express.js.com)

# To Do
- [x] Create Dockerfile
- [X] Basic Express Project
- [x] Set up Eslint
- [ ] Set up Jest
- [ ] Set up Playwright (E2E CRUD Tests)

## Running In Docker

### To build the application:

```docker build -t express-template .```

### To run the application

```docker run -p <local port number>:3000 express-template```

* <local port number>: The port on your machine where you want to access the app (e.g., 8080).
* 3000: The port inside the Docker container where the app is running as configured by the Dockerfile.

> Example<br>
> docker run  -p 8080:3000 express-template
