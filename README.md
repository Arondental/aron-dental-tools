# Aron Dental Tools

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/getaron-ai-257c0357/badge.svg)](https://www.tensorblock.co/mcp/servers/getaron-ai-257c0357)

Free public remote MCP server for dental practices, built by [Aron Dental AI](https://getaron.ai).

Aron Dental Tools gives dental office managers, front-desk teams, and practice owners instant access to 17 practical front-desk calculators, script generators, review link builders, and dental SEO checks inside any MCP-compatible AI app.

- **Hub & Setup Guide:** https://getaron.ai/ai-tools
- **Website:** https://getaron.ai
- **MCP Endpoint (Streamable HTTP):** `https://tools.getaron.ai/mcp` (no authentication required)
- **Privacy Policy:** https://getaron.ai/privacy
- **Terms of Service:** https://getaron.ai/terms
- **Official MCP Registry:** `ai.getaron/aron-dental-tools`

## Tools Included (17)

1. `missed_call_calculator` - Weekly, monthly, and yearly new-patient production at risk from missed calls.
2. `google_review_link_generator` - Direct Google review link from a Place ID or g.page link, plus Maps lookup steps and QR code ideas.
3. `dental_logo_generator` - Clean SVG logo concept from practice name, style, colors, and icon.
4. `patient_recall_calculator` - Inactive-patient revenue left on the table and projected recall recovery.
5. `marketing_budget_calculator` - Monthly dental marketing budget and channel breakdown by practice size and goal.
6. `dental_forms_generator` - Structured patient form templates (intake, medical history, consents, HIPAA acknowledgment, financial policy).
7. `social_media_calendar` - Dental social media post ideas and captions by practice type and month.
8. `dental_business_plan_outline` - Structured dental practice business plan outline by stage and goals.
9. `website_templates` - Dental website template recommendations by specialty.
10. `ada_widget_info` - Details and install overview for Aron's free ADA website accessibility widget.
11. `hipaa_email_checklist` - Practical checklist for spotting PHI in office emails (never accepts pasted email text).
12. `practice_scorecard_info` - Overview of Aron's free local competitor Dental Practice Scorecard.
13. `patient_message_writer` - Reusable SMS and email templates with safe placeholders (recall, no-show, reactivation, review request, reminders).
14. `front_desk_script_generator` - Dental front-desk phone scripts for new patients, after-hours, insurance, billing questions, emergencies, and cancellations.
15. `cdt_insurance_explainer` - Plain-English front-desk guide to any CDT dental procedure code, typical insurance coverage, and dental insurance terms.
16. `dental_seo_checklist` - Live public homepage, robots.txt, and llms.txt audit for dental SEO and AI search crawlers (or general checklist).
17. `about_aron` - Official company profile for Aron Dental AI.

## Connecting to AI Apps

The server is hosted remotely, so there is nothing to install. Add this URL as a remote MCP server (Streamable HTTP, no authentication):

```
https://tools.getaron.ai/mcp
```

- **Claude:** Add a custom remote connector pointing to `https://tools.getaron.ai/mcp` (no authentication).
- **ChatGPT:** Connect via the Aron Dental Tools connector or remote MCP URL `https://tools.getaron.ai/mcp`.
- **Cursor:** Add it to `~/.cursor/mcp.json`:

  ```json
  {
    "mcpServers": {
      "aron-dental-tools": {
        "url": "https://tools.getaron.ai/mcp"
      }
    }
  }
  ```

- **VS Code (GitHub Copilot):** Add it to `.vscode/mcp.json`:

  ```json
  {
    "servers": {
      "aron-dental-tools": {
        "type": "http",
        "url": "https://tools.getaron.ai/mcp"
      }
    }
  }
  ```

- **Claude Code:**

  ```bash
  claude mcp add --transport http aron-dental-tools https://tools.getaron.ai/mcp
  ```

- **MCP Clients / Inspectors:** Point any Streamable HTTP MCP client to `https://tools.getaron.ai/mcp`.
- **Gemini CLI:** Install the extension from this repository:

  ```bash
  gemini extensions install https://github.com/Arondental/aron-dental-tools
  ```

Step-by-step setup for each app: https://getaron.ai/ai-tools

## Example Prompts

- "How much new-patient production is my dental office losing from 12 missed calls a week?"
- "Make a Google review link and QR code idea for my practice."
- "Write a front-desk phone script for after-hours emergency calls."
- "Draft a recall reminder text message template for patients who are overdue for a cleaning."
- "Run a dental SEO and AI-search check on my practice website."
- "Explain CDT code D2740 in plain English for my front desk."

## Privacy & No-PHI Guarantee

- Public tools only. No authentication, no database connection, and no access to patient records.
- Do not enter Protected Health Information (PHI) or real patient details into any tool.
- The HIPAA email tool provides a checklist only and does not accept pasted email text.
- SEO audit results for public sites are cached for 10 minutes; nothing else is kept. Only standard runtime error logs are kept for reliability.

## Development & Testing

```bash
npm install
npm run typecheck
npm test
```

## License

MIT License. See [LICENSE](./LICENSE).
