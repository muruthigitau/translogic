### TransLogic

Comprehensive logistics and transportation management platform designed to streamline fleet operations, freight movement, cross-border logistics, shipment tracking, and related business processes. It provides centralized management of vehicles, drivers, shipments, routes, border crossings, documentation, customers, invoicing, notifications, and logistics operations.

### Installation

You can install this app using the [bench](https://github.com/frappe/bench) CLI:

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app $URL_OF_THIS_REPO --branch develop
bench install-app translogic
```

### Contributing

This app uses `pre-commit` for code formatting and linting. Please [install pre-commit](https://pre-commit.com/#installation) and enable it for this repository:

```bash
cd apps/translogic
pre-commit install
```

Pre-commit is configured to use the following tools for checking and formatting your code:

- ruff
- eslint
- prettier
- pyupgrade

### License

agpl-3.0
