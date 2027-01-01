AutoCV
======

Curriculum Vitae Generator adapted for Static Web Hosting & Recruiter Relationship Manager.

AutoCV is a desktop application, with its interface in French. Your data stays on your computer.

- **Career**: record your whole career once.
- **Targets**: for each job ad or type of job, choose what to show, see which of your skills the ad names, and get a CV and a cover letter as PDF.
- **Themes**: the same colours and fonts for the CV, the letter and the website. A theme is plain CSS, installed from a ZIP file.
- **Website**: a small static site made from your career, with your projects and a contact page. AutoCV sends it to your web host by FTP, to a git repository (GitHub, GitLab or Codeberg Pages), or to a folder.
- **Plugins**: more screens, installed from a ZIP file. Each one runs isolated and only gets the access shown before installation.
- **Coaching** (included plugin): a job search journey with missions and badges, interview practice and first weeks at work.

## Getting started

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 22.12 or later.

```sh
git clone https://github.com/CodeExp/AutoCV.git
cd AutoCV
npm install
npm start
```

The first start also downloads Electron, so it takes longer. "Charger l'exemple" loads a fictional career.

| Command | Use |
| --- | --- |
| `npm start` | Build and open the application |
| `npm run dev` | Open the application and update it as the code changes |
| `npm test` | Run the tests |
| `npm run examples` | Build an example website for each theme in `examples-dist/` |
| `npm run build` | Check the types and build the interface |
| `npm run package` | Create the installer for your system in `release/` |

Publishing a release on GitHub creates the installers for Windows, macOS and Linux and attaches them to it.

## Planned features

- Application management with record of documents sent and recruiters' contact details
- Connections to external services and social networks

## Technologies

- [ElectronJS](https://www.electronjs.org/)
- [React](https://react.dev/)
- [JSON Resume](https://jsonresume.org/), the format given to themes and plugins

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
