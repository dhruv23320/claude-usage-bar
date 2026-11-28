# usage-bar

A small Claude Code mod that shows your plan usage in a thin bar above the prompt box:

`5h limit: 23% used (resets in 2h 10m) · Weekly: 41% used (resets in 3d 4h) · Context: 35%`

The numbers are the rate limit figures Claude Code reports after each reply. The text turns yellow at 80% and red at 90%. If your account reports no plan limits, the bar shows an estimated session cost instead. Press **Hide** on the bar, or type `/usage-bar`, to hide it. Type `/usage-bar` again to bring it back.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install usage-bar --marketplace dhruv23320/claude-usage-bar
```

Answer `y` to add the marketplace, then press Enter to pick the user scope. It then shows in every new session.

From a shell:

```
claude plugin install usage-bar --marketplace dhruv23320/claude-usage-bar
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `dhruv23320/claude-usage-bar`, then Add plugin.
