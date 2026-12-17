# Soffx agent tariffs on the site: frontend guide

This guide is for the "Tarifni tanlang" card. One agent, for example Montajchi, has several tariffs: Mini, Standart, Biznes. Each tariff has a monthly price and Soffx credits a month. The user picks "Oylik" (one month) or "Yillik" (12 months at once with a discount). The tariffs, prices, credits, descriptions, the "Ommabop" badge and the discount are all set in the admin. Do not hardcode them.

**Prices are in so'm.** Show them as so'm, not dollars: Click, Payme and the card charge exactly these numbers.

All paths are under `https://api.soff.uz/api/v1/customer/`.

## 1. The tariffs: `GET platform-sub/agents/plans/?agent=montage`

No sign-in needed. Only tariffs on sale, already in display order.

```json
[
  {"id": 3, "agent": "montage", "name": "Mini", "price": 290000,
   "yearly_price": 2784000, "yearly_price_per_month": 232000, "yearly_discount": 20,
   "credits": 2900, "description": "Oyiga: ~4 daqiqa montaj + 1 motion video", "is_popular": false},
  {"id": 4, "agent": "montage", "name": "Standart", "price": 590000,
   "yearly_price": 5664000, "yearly_price_per_month": 472000, "yearly_discount": 20,
   "credits": 5900, "description": "Oyiga: ~8 daqiqa montaj + 3 motion video", "is_popular": true}
]
```

How to fill the card:

| On the card | Oylik | Yillik |
|---|---|---|
| Big price, "/ oy" | `price` | `yearly_price_per_month` |
| Under it, if you want to show it | — | "Yiliga `yearly_price` so'm" |
| Badge on the "Yillik" switch | — | `-{yearly_discount}%` |
| "N kredit" | `credits` | `credits` (credits come every month in both cases) |
| Line under the price | `description` | `description` |
| "OMMABOP" badge, preselected | `is_popular` | `is_popular` |

An empty list means the agent has no tariffs. Then hide the card.

## 2. Buy: `POST platform-sub/agents/buy/`

This is the same endpoint as before. Send `plan` instead of `agent`:

```json
{"plan": 4, "period": "year", "provider": "payme", "return_url": "https://soff.uz/soffx/montage"}
```

| Field | What it is |
|---|---|
| `plan` | the tariff's `id` |
| `period` | `month` (default) or `year` |
| `provider` | `card` (default; then also send `card`), `click` or `payme` |
| `card` | the saved card's id, only with `card` |
| `return_url` | only with Click and Payme: where to send the user back, on soff.uz |

The rest works as in `soffx_agent_purchase_frontend_guide.md` (card) and `soffx_agent_click_payme_frontend_guide.md` (Click and Payme):

- With a card, the `201` response means the agent is open.
- With Click or Payme, open `url`. After the user returns, poll `GET platform-sub/agents/my/`.

The `201` response now also has `plan`, `months` (1 or 12) and `credits`:

```json
{"id": 52, "agent": "montage", "title": "Montajchi", "amount": 5664000, "provider": "card",
 "status": "paid", "plan": 4, "months": 12, "credits": 5900,
 "ends_at": "2027-12-17T12:00:00", "created_at": "2026-12-17T12:00:00"}
```

Errors besides the ones in the other guides:
- `400 {"plan": ["Bu tarif sotuvda yo'q"]}`: the tariff was taken off sale. Reload the tariffs.
- `400 {"plan": ["Tarifni tanlang"]}`: neither `plan` nor `agent` was sent, or both were.

## 3. What the user gets

- **Oylik:** the agent opens for 30 days, and the month's credits go to the user's business in Soffx right after payment.
- **Yillik:** the agent opens for 365 days. The first month's credits come right after payment, then one month's credits every 30 days.
- If the user already has this agent, the new days start when the current ones end.
- The credits show in Soffx's own balance, the same one the Soffx screens already show. If the user has no business in Soffx yet, the credits arrive when they create it.

## Old purchase by `agent`

`{"agent": "montage", ...}` with the agent's one price (`GET platform-sub/agents/`) still works and gives no credits. Once an agent has tariffs, use the tariffs.
