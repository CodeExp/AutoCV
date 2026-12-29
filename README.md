AutoCV
======

Curiculum Vitae Generator adapted for Static Web Hosting & Recruiter Relationship Manager.

The first version is a desktop application, with its interface in French: fill in a form, see your CV update as you type, then save it as an HTML page or a PDF. Your CV is stored on your computer only.

## Getting started

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 22.12 or later.

```sh
git clone https://github.com/CodeExp/AutoCV.git
cd AutoCV
npm install
npm start
```

The first start also downloads Electron, so it takes longer. "Charger l'exemple" fills the form with a fictional CV.

| Command | Use |
| --- | --- |
| `npm start` | Build and open the application |
| `npm run dev` | Open the application and update it as the code changes |
| `npm test` | Run the tests |
| `npm run package` | Create the installer for your system in `release/` |

Publishing a release on GitHub creates the installers for Windows, macOS and Linux and attaches them to it.

Planned features :
- Record your route information in the application
- Management of your design via an automatically adapted template in HTML and PDF format
- Generate your CV from the career information selected for each version
- Generate a new CV in PDF format for each new application
- Application management with record of documents sent and recruiters' contact details
- Extensions to add connections to external services, social networks and other functionalities

Technologies :
- [ElectronJS](https://www.electronjs.org/)
- [React](https://react.dev/)
