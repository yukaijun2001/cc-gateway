# Claude Fable 5.2 pricing and usage metadata

Verified on **2026-11-10** against Anthropic-owned documentation and the official Anthropic Python SDK. Scope: the first-party Claude Messages API, model `claude-fable-5-2`, USD, global inference, published token prices before negotiated discounts. This note records research; it does not claim a live request, invoice, or gateway settlement was tested.

## Verified token prices

All numbers are **USD per 1,000,000 tokens**. Column order matches the gateway's five token categories.

| Execution mode | Input | Output | Cache read | Cache write, 5m | Cache write, 1h |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard | 8 | 40 | 0.20 | 10 | 16 |
| Fast | 16 | 80 | 0.40 | 20 | 32 |
| Batch | 4 | 20 | 0.10 | 5 | 8 |

- **Standard: directly published.** Anthropic's [Fable 5.2 overview](https://platform.claude.com/docs/en/models/fable-5-2/overview#pricing) and [what's-new pricing table](https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2#pricing) list all five Standard categories.
- **Fast input/output: directly published; cache prices: derived from explicit stacking rules.** [Fast mode pricing](https://platform.claude.com/docs/en/build-with-claude/fast-mode#pricing) lists 16/80 and says prompt-cache multipliers apply on top. For this model, the published cache-read multiplier is `0.025`, write-5m is `1.25`, and write-1h is `2`. Therefore Fast cache prices are `16 * 0.025 = 0.40`, `16 * 1.25 = 20`, and `16 * 2 = 32`. The result is exactly `2 * Standard` across all five categories. [Pricing: prompt caching](https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching)
- **Batch input/output: directly published; cache prices: derived from explicit stacking rules.** The [Batch pricing table](https://platform.claude.com/docs/en/about-claude/pricing#batch-processing) lists 4/20 for Fable 5.2. The same [pricing page](https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching) explicitly says cache multipliers stack with the Batch discount. Applying `0.025`, `1.25`, and `2` to the Batch input price of 4 gives 0.10/5/8, exactly `0.5 * Standard`.
- **Fast and Batch cannot be combined.** Anthropic explicitly excludes Fast mode from the Batch API. A `Fast * Batch` product would represent an unsupported execution mode. [Fast mode: considerations](https://platform.claude.com/docs/en/build-with-claude/fast-mode#considerations)

The pricing page separately documents a `1.1` multiplier on all token categories for US-only inference; the table above assumes default global inference. Partner-operated cloud pricing is independent. These are separate considerations from the three mode multipliers. [Pricing: data residency](https://platform.claude.com/docs/en/about-claude/pricing#data-residency-pricing)

## Enabling Fast correctly

For the first-party Claude Messages API, retain **top-level `"speed": "fast"` in the JSON body sent to `POST /v1/messages`**. Its documented request values are `"standard"`, `"fast"`, or `null`; `service_tier` does not enable Fast. [Create a Message](https://platform.claude.com/docs/en/api/messages/create), [Fast mode: basic usage](https://platform.claude.com/docs/en/build-with-claude/fast-mode#basic-usage)

**Fable 5.2 needs no `fast-mode-2026-02-01` beta header.** The [Fable 5.2 migration guide](https://platform.claude.com/docs/en/models/fable-5-2/migration-guide) states this explicitly and says requests that still send that header continue to work on the Claude API. The [Fast availability table](https://platform.claude.com/docs/en/build-with-claude/fast-mode#availability) marks the older Opus 5/4.8 research-preview modes as requiring that header; it does not apply that requirement to Fable 5.2.

This is platform-specific: Microsoft Foundry uses a separate `claude-fable-5-2-fast` deployment and requires omitting `speed`. Do not use that model-ID convention as the first-party Messages API convention. [Fast mode: basic usage](https://platform.claude.com/docs/en/build-with-claude/fast-mode#basic-usage)

## Upstream request and response metadata

| Field | Documented values | Meaning |
| --- | --- | --- |
| Request `speed` | `standard`, `fast`, or `null` | Requested inference-speed configuration |
| Response `usage.speed` | `standard`, `fast`, or `null`/absent | Inference speed actually used |
| Request `service_tier` | `auto`, `standard_only` | Capacity-selection preference; `batch` is not a supported request value |
| Response `usage.service_tier` | `standard`, `priority`, `batch`, or `null`/absent | Capacity/service tier actually assigned |

Sources: [Messages request reference](https://platform.claude.com/docs/en/api/messages/create), [Fast: checking which speed was used](https://platform.claude.com/docs/en/build-with-claude/fast-mode#checking-which-speed-was-used), [service-tier guide](https://platform.claude.com/docs/en/api/service-tiers#using-service-tiers), and the official SDK's pinned [Usage type](https://github.com/anthropics/anthropic-sdk-python/blob/f0e30dcc1740e121bcd08dff3341bfbd0e4f9fb0/src/anthropic/types/usage.py).

The SDK declares `service_tier` as `Optional[Literal["standard", "priority", "batch"]]` and `speed` as `Optional[Literal["standard", "fast"]]`, with both defaulting to `None`. Its comments describe each as the value used for that request. This confirms that missing metadata is representable and must not be misreported as observed Standard execution.

**Fast is not Priority Tier.** `service_tier: "auto"` can fall back from legacy Priority capacity to Standard capacity; that describes capacity selection, not a change in inference speed. Anthropic says Fast is unavailable with a Priority Tier commitment, and the service-tier guide expressly excludes Fable 5.2 from supported Priority Tier models. [Fast considerations](https://platform.claude.com/docs/en/build-with-claude/fast-mode#considerations), [service-tier assignment](https://platform.claude.com/docs/en/api/service-tiers#how-requests-get-assigned-tiers), [Priority supported models](https://platform.claude.com/docs/en/api/service-tiers#supported-models)

### Requested Fast versus actual Standard

Anthropic documents that a successful `speed: "fast"` request on a supported model returns `usage.speed: "fast"`. Exceeding Fast capacity/rate limits produces `429` or `529`; it is not documented as a silent Fast-to-Standard downgrade for Fable 5.2. The guide's silent Standard-speed exception is the old Opus 4.6 behavior. [Checking which speed was used](https://platform.claude.com/docs/en/build-with-claude/fast-mode#checking-which-speed-was-used)

The documented Standard fallback is **caller-controlled**: catch a Fast rate-limit failure and retry without `speed: "fast"`. Default SDK retries may retry `429` twice before that handling, unless configured otherwise. [Retries and fallbacks](https://platform.claude.com/docs/en/build-with-claude/fast-mode#retries-and-fallbacks)

Billing implications for this gateway are implementation recommendations, not additional upstream API guarantees:

1. Use a validated upstream `usage.speed` for settlement. If a provider returns `standard` after a Fast request, use Standard rates and retain the requested value separately for diagnostics. Do not assert this is normal automatic Fable fallback.
2. Do not infer Fast from `usage.service_tier: "priority"`, request `service_tier: "auto"`, model latency, or the presence of a beta header.
3. A preview can show the requested-mode estimate, but it is an estimate until execution evidence arrives. Final settlement must not inherit caller-controlled `speed`/`service_tier` when upstream metadata contradicts it.
4. Missing speed/tier metadata needs an explicit gateway policy and an observable evidence gap. The official SDK permits absence; documentation alone does not establish what an arbitrary compatibility provider executed.

## Batch has a distinct lifecycle

Anthropic's [Batch processing guide](https://platform.claude.com/docs/en/build-with-claude/batch-processing#how-the-message-batches-api-works) describes asynchronous creation, independent processing, status polling, and later result retrieval. The lifecycle is separate from an ordinary synchronous Messages request:

1. Create with `POST /v1/messages/batches`, providing requests with unique `custom_id` values and Message `params`.
2. Persist the resulting `msgbatch_...` ID. Its initial `processing_status` is `in_progress`.
3. Poll `GET /v1/messages/batches/{message_batch_id}` until `ended`. Cancellation goes through `canceling` and eventually `ended`.
4. Download/stream `results_url` as JSONL and match each outcome using `custom_id`; result order is not guaranteed.
5. Settle successful item results. Documented outcomes are `succeeded`, `errored`, `canceled`, and `expired`; the latter three are not billed.

Sources: [prepare/create](https://platform.claude.com/docs/en/build-with-claude/batch-processing#prepare-and-create-your-batch), [tracking](https://platform.claude.com/docs/en/build-with-claude/batch-processing#tracking-your-batch), [results](https://platform.claude.com/docs/en/build-with-claude/batch-processing#retrieving-batch-results), [cancellation](https://platform.claude.com/docs/en/build-with-claude/batch-processing#canceling-a-message-batch).

Most batches complete within an hour; unfinished requests expire after 24 hours. Results remain available for 29 days after creation. Prompt-cache and Batch savings stack, but cache hits are best-effort because requests can execute concurrently and in any order. [Batch limitations](https://platform.claude.com/docs/en/build-with-claude/batch-processing#batch-limitations), [Batch caching](https://platform.claude.com/docs/en/build-with-claude/batch-processing#using-prompt-caching-with-message-batches)

**Gateway implication:** merely accepting a caller's `service_tier: "batch"` cannot create a real upstream Batch request. Require trusted internal Batch execution context or validated upstream Batch evidence for discounted settlement. If no Batch lifecycle is implemented, a price preview can describe its rates, but it must not imply that a synchronous `/v1/messages` call receives them. This recommendation follows the request enum and distinct lifecycle above.

## Token categories and settlement formula

Use the upstream usage counters without charging cached tokens again as ordinary input:

| Gateway category | Upstream usage field |
| --- | --- |
| Input | `input_tokens` |
| Output | `output_tokens` |
| Cache read | `cache_read_input_tokens` |
| Cache write, 5m | `cache_creation.ephemeral_5m_input_tokens` |
| Cache write, 1h | `cache_creation.ephemeral_1h_input_tokens` |

Anthropic defines `total_input_tokens = input_tokens + cache_read_input_tokens + cache_creation_input_tokens`. `cache_creation_input_tokens` equals the sum of the two TTL counters; it is an aggregate, not another billable category. `input_tokens` excludes cache reads and writes. [Prompt caching: usage breakdown](https://platform.claude.com/docs/en/build-with-claude/prompt-caching#tracking-cache-performance), [TTL breakdown](https://platform.claude.com/docs/en/build-with-claude/prompt-caching#tracking-cache-performance)

The formula for the five requested categories, assuming complete counters and global inference, is:

```text
standard_token_cost_usd = (
    input_tokens * 8
  + output_tokens * 40
  + cache_read_input_tokens * 0.20
  + ephemeral_5m_input_tokens * 10
  + ephemeral_1h_input_tokens * 16
) / 1_000_000

mode_multiplier = 2 for observed Fast
                = 0.5 for trusted Batch execution
                = 1 for Standard

token_cost_usd = standard_token_cost_usd * mode_multiplier
```

Fast and Batch must remain mutually exclusive. If a provider only supplies the aggregate cache-write counter, a split between 5m and 1h is not established by that aggregate alone. `output_tokens` already includes billed reasoning tokens; the SDK says its output-details object is an observability breakdown, not an additional billable count. [Pinned SDK Usage type](https://github.com/anthropics/anthropic-sdk-python/blob/f0e30dcc1740e121bcd08dff3341bfbd0e4f9fb0/src/anthropic/types/usage.py)

## Verification evidence and limits

- Official HTML pages were opened successfully through the available web-search/open tool on 2026-11-10. Pricing was cross-checked against the model-specific overview, what's-new page, main pricing page, and Fast guide; only first-party claims are used here.
- The official SDK source was retrieved directly with HTTP **200**, including the commit-pinned non-beta Usage file above. Its exact response enums agree with the documentation.
- The prior direct `.md` retrieval failures reported during the parent task do not prevent verification: HTML documentation and official SDK sources supplied the needed evidence. This research did not independently reproduce those earlier failures.
- The cache prices for Fast and Batch are explicitly identified as calculations from documented stacking rules, rather than falsely described as separately printed five-column mode tables.
- No Anthropic credential was acquired, no paid inference was submitted, and no invoice was compared. Provider-specific metadata fidelity and the gateway's settlement behavior require separate runtime/tests; neither is claimed verified by this note.
