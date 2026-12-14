# Mohau Letooane · Software Developer

**[View the live portfolio on Netlify](https://admirable-faloodeh-109877.netlify.app/)** · [Download my CV (PDF)](https://admirable-faloodeh-109877.netlify.app/Mohau_Letooane_CV.pdf) · [LinkedIn](https://www.linkedin.com/in/mohau-letooane-4b30b22a7/) · [Email](mailto:letooanemohau66@gmail.com)

I’m Mohau, a three-time cum laude graduate in Information Technology. I build web and mobile applications and 2D games. This portfolio brings together six of my projects and a graphics experiment of its own.

[![Portfolio homepage showing a black hole cursor drawing stars into orbit beside a violet ringed planet](.github/portfolio.jpg)](https://admirable-faloodeh-109877.netlify.app/)

## Explore the portfolio

- **Move the pointer** through the starfield to pull nearby stars into orbit. Click or tap to scatter them.
- **Drag the planet** to change its rotation and the angle of its rings. With the planet focused, use the arrow keys to rotate it and <kbd>Home</kbd> to reset the view.
- **Filter the projects** by Apps or Games and select a card to open its source code.
- **Turn off Motion** to pause the starfield and skip scroll animations. The site also respects your device’s reduced-motion setting.

## Selected projects

| Project | What I built | Technologies |
| --- | --- | --- |
| [Fixem](https://github.com/Mohau051/fixem) | A platform where young South Africans can find work, complete short courses and earn digital badges. | Flutter, Firebase |
| [FlowFinance](https://github.com/Mohau051/FlowFinance-Mobile-Application-) | An expense tracker that syncs transactions and spending insights across web and mobile. | ASP.NET MVC, Flutter, Firebase |
| [Hospital Management](https://github.com/Mohau051/HospitalManagement) | A mobile app for patients to book appointments and hospital staff to manage them. | Flutter, Dart, Firebase |
| [RobotDrop](https://github.com/Mohau051/RobotDrop) | An endless runner where players guide a robot down platforms while dodging spikes and enemies. | Unity, C# |
| [KnightMaze](https://github.com/Mohau051/KnightMaze) | A dungeon maze where players evade patrolling monsters and find the key to escape. | Unity, C# |
| [MemoDash](https://github.com/Mohau051/MemoDash-) | An underwater runner where players steer a fish through currents and past predators. | Unity, C# |

## How the site works

The portfolio is a static site built with HTML, CSS and vanilla JavaScript. Netlify serves the files directly from the repository root. The site requires no build step or package installation.

- [`stars.js`](stars.js) uses the Canvas 2D API to give each star its own drift, brightness and response to the pointer.
- [`planet.js`](planet.js) uses WebGL 2 shaders to render the globe, atmosphere and rings. A static image takes over when WebGL 2 is unavailable.
- [`portfolio.js`](portfolio.js) handles navigation, project filters, motion preferences and scroll animations using the Intersection Observer API.
- [`index.html`](index.html) and [`style.css`](style.css) define the content and responsive layout. Fonts, artwork and technology icons are stored in [`assets/`](assets/).

## Run locally

With Git and Python 3 installed, run the following commands in a terminal.

```sh
git clone https://github.com/Mohau051/Portfolio_Mohau.git
cd Portfolio_Mohau
python3 -m http.server 4173 --bind 127.0.0.1
```

Open <http://127.0.0.1:4173> in your browser. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> in the terminal to stop the server.
