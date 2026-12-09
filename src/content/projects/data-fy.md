---
title: Data-fy
shortDescription: Developed and deployed a full-stack Spotify analytics application with React, Spring Boot, and Google Cloud, emphasizing intentional media consumption, time awareness, and constructive listening alternatives.
displayOrder: 3
category: Software
status: archived
statusLabel: Retired deployment · 2023
visible: true
detailPage: true
role: Independent full-stack development, API integration, and cloud deployment
technologies: [Java, Spring Boot, React, Google Cloud, Spotify API, Docker]
engineeringHighlights:
  - Maintained the cloud deployment for over two years without experiencing downtime or operational issues. Consolidated multiple Spotify API resources into a unified response model through concurrent processing, bounded pagination, and analytical transformations.
links:
  - label: View on GitHub
    href: https://github.com/valentinojosh/data-fy
    kind: source
deployment: retired
deploymentNote: Built in 2023 and maintained on Google Cloud for over two years without experiencing downtime or operational issues. The original deployment is now retired, and a credential-free local demonstration is available.
image: ../../media/projects/data-fy-listening-summary.png
imageAlt: Data-fy Listening Summary with annual and daily estimates, a listening-time gauge, and constructive alternatives using fictional data.
screenshotGallery:
  caption: Application screenshots use fictional listening data.
  supporting:
    - image: ../../media/projects/data-fy-top-genres.png
      alt: Data-fy radial chart with weighted scores for six genres from fictional listening data.
    - image: ../../media/projects/data-fy-top-artists.png
      alt: Data-fy ranking of five fictional artists with controls for the artist affinity period.
    - image: ../../media/projects/data-fy-top-tracks.png
      alt: Data-fy ranking of five fictional tracks with the corresponding artists and affinity-period controls.
    - image: ../../media/projects/data-fy-mobile-dashboard.png
      alt: Data-fy mobile dashboard with fictional account controls and the Top Genres chart.
---

## An application across service boundaries

I designed and developed Datafy's React dashboard, Spring Boot backend, Spotify integration, and container packaging, deploying the application through Google Cloud.

The stateless backend consolidates multiple Spotify API resources into a unified response model using concurrent processing, bounded pagination, weighted genre ranking, and recommendation enrichment. Profile-based secret management supports local, containerized, and cloud environments.

## Listening awareness and constructive alternatives

Datafy translates listening data into interactive visualizations and annual and daily listening-time estimates, putting the time commitment of listening habits into perspective. Constructive alternatives encourage users to redirect some of that time toward learning, reflection, and other meaningful activities.

The application includes a reproducible local demonstration using deterministic fictional account data, supported by automated backend and frontend tests.
