# Bouncer Billy

A standalone Discord gatekeeper bot that manages channel access through disclaimer embeds and role grants. Users click "I Agree" on a posted disclaimer, the bot grants the corresponding role, and Discord's native permissions unlock the gated channels. No AI, no LLM — just a polite robotic bouncer.

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- A Discord bot application ([create one here](https://discord.com/developers/applications))

## Discord Application Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and create a new application.
2. Under **Bot**, click **Reset Token** and copy the token for your `.env` file.
3. Under **Bot → Privileged Gateway Intents**, enable **Server Members Intent**.
4. Under **OAuth2 → URL Generator**:
   - Select scopes: `bot`
   - Select permissions: `Manage Roles`, `Send Messages`, `Embed Links`, `Read Message History`, `View Channels`
   - Copy the generated URL and open it in your browser to invite the bot.
5. **Important — Role Hierarchy**: In your server's role settings, drag the bot's role **above** all access roles it needs to grant. Discord does not allow a bot to assign roles that are at or above its own position.

## Installation

```bash
npm install
```

## Configuration

1. Copy `.env.example` to `.env` and fill in your values:

   ```
   BOT_TOKEN=your-bot-token-here
   GUILD_ID=your-guild-id-here

   ACCESS_CHANNEL_ID=your-access-channel-id-here
   SPOILERS_ROLE_ID=your-spoilers-role-id-here
   MATURE_ROLE_ID=your-mature-role-id-here
   ```

   All Discord IDs (guild, channel, role) live in `.env` so they stay out of config files and are easy to change per deployment.

2. Edit `gates.json` to define your gated areas. Each gate requires:

   | Field              | Type   | Description                                           |
   | ------------------ | ------ | ----------------------------------------------------- |
   | `key`              | string | Unique identifier (e.g. `"spoilers"`)                 |
   | `label`            | string | Human-readable name shown in confirmations             |
   | `roleId`           | string | Env var reference for the role ID (e.g. `"$SPOILERS_ROLE_ID"`) |
   | `displayChannelId` | string | Env var reference for the channel ID (e.g. `"$ACCESS_CHANNEL_ID"`) |
   | `buttonText`       | string | Label on the accept button (e.g. `"I Agree"`)         |
   | `disclaimerTitle`  | string | Embed title                                           |
   | `disclaimerText`   | string | Embed body (supports Discord markdown)                 |
   | `version`          | number | *(optional)* Version number for future re-accept support |

   Example:

   ```json
   {
     "gates": [
       {
         "key": "spoilers",
         "label": "Spoiler Channels",
         "roleId": "$SPOILERS_ROLE_ID",
         "displayChannelId": "$ACCESS_CHANNEL_ID",
         "buttonText": "I Agree",
         "disclaimerTitle": "⚠️ Spoiler Access",
         "disclaimerText": "These channels may contain unmarked spoilers. Proceed at your own risk."
       }
     ]
   }
   ```

   Values starting with `$` are resolved from environment variables at startup. You can also use literal IDs directly if preferred.

   **Tip**: You can map multiple channels to the same role by giving them a shared access role (e.g. `access_spoilers`) and adding that role to each channel's Discord permission overrides.

## Running

**Development:**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

**Docker:**

```bash
docker build -t bouncer-billy .
docker run -d --name bouncer-billy --env-file .env -v bouncer-data:/app/data bouncer-billy
```

The `--env-file .env` flag passes your token and IDs into the container. The named volume `bouncer-data` persists acknowledgment records and message tracking across container restarts and recreations.

You can also pass env vars individually with `-e`:

```bash
docker run -d --name bouncer-billy \
  -e BOT_TOKEN=... \
  -e GUILD_ID=... \
  -e ACCESS_CHANNEL_ID=... \
  -e MATURE_ROLE_ID=... \
  -v bouncer-data:/app/data \
  bouncer-billy
```

## How It Works

1. On startup, the bot posts (or updates) a disclaimer embed in each gate's `displayChannelId`.
2. Each embed has an "I Agree" button.
3. When a user clicks the button, the bot grants them the mapped role.
4. That role unlocks gated channels through normal Discord permission overrides.
5. All acknowledgments are logged to `data/acks.json`.

## Project Structure

```
src/
  index.ts                  Entry point
  config.ts                 Loads and validates gates.json
  types.ts                  TypeScript interfaces
  events/
    ready.ts                Refreshes gate messages on startup
    interactionCreate.ts    Handles button clicks
  services/
    gateService.ts          Posts embeds, grants roles
    ackStore.ts             Acknowledgment logging
  utils/
    logger.ts               Timestamped console logger
gates.json                  Gate definitions (edit this)
data/
  acks.json                 Acknowledgment log (auto-generated, gitignored)
  gate-messages.json        Tracks posted message IDs (auto-generated, gitignored)
```

## Future Enhancements

- Versioned disclaimers (require re-acceptance after updates)
- Staff commands to reset a user's access
- Audit logging
- Timed/temporary access
- Admin command to refresh all panels on demand
- Multi-guild support
