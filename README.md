AutoCV
======

Curriculum Vitae Generator adapted for Static Web Hosting & Recruiter Relationship Manager.

## Project status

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
| `npm run build` | Check the types and build the interface |

## Planned features

The first version covers entering a CV and exporting it with one template. The goals of the project are:

- Record your career information in the application
- Management of your design via an automatically adapted template in HTML and PDF format
- Generate your CV from the career information selected for each version
- Generate a new CV in PDF format for each new application
- Application management with record of documents sent and recruiters' contact details
- Extensions to add connections to external services, social networks and other functionalities

## Technologies

- [ElectronJS](https://www.electronjs.org/)
- [React](https://react.dev/)

## Contributing

Ideas, feedback and documentation improvements are welcome.

### Share an idea or report a problem

- Look through the [existing issues](https://github.com/CodeExp/AutoCV/issues) first, then [open a new one](https://github.com/CodeExp/AutoCV/issues/new) if yours is not there.
- For a feature, describe what you want to do and why, for example "I want to send a different CV to each recruiter".
- For open questions, use [Discussions](https://github.com/CodeExp/AutoCV/discussions).
- Issues are public: do not include personal details from a real CV.

### Propose a change

1. For anything larger than a small fix, open an issue first so that the approach can be agreed on.
2. [Fork the repository](https://github.com/CodeExp/AutoCV/fork) and create a branch from `master`.
3. Make your change, keeping each pull request to one subject.
4. Open a pull request against `master` that explains what changes and why, with a link to the related issue if there is one.

Before opening the pull request, run `npm test` and `npm run build`, which also checks the types.

## License

Copyright (C) 2014-2026 Alexandre Achain

AutoCV is free software, licensed under the [GNU Affero General Public License](LICENSE), version 3 or, at your option, any later version (`AGPL-3.0-or-later`). If you distribute a modified version, or let people use one over a network, you must make its source code available to them under the same license.
