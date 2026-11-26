/**
 * An authored node carries no sampling parameter unless the agent sets one.
 *
 * `addNode` seeds a node from `defaultConfigFor(kind)`, and fancy-flow's
 * `llm_call` declared `temperature` with `default: 0.7` until it was removed.
 * So every `llm_call` this server added carried `temperature: 0.7`, the host's
 * adapter sent it, and current Anthropic models reject a request that sets it.
 *
 * This server has no default of its own: the fix is in fancy-flow, and these
 * tests pin that what an agent gets from `add_node` / `describe_node_kind` is
 * absent rather than 0.7, and that an explicit value is carried unchanged.
 */
import { describe, expect, test } from "vitest";
import { addNode, describeKind, type WorkflowDraft } from "../src/authoring";

function draft(): WorkflowDraft {
  return { id: "w1", name: "Test flow", graph: { nodes: [], edges: [] } as never };
}

function config(d: WorkflowDraft, id: string): Record<string, unknown> {
  const node = d.graph.nodes.find((n) => n.id === id) as unknown as { data: { config: Record<string, unknown> } };
  return node.data.config;
}

describe("sampling parameters are not defaulted", () => {
  test("a freshly added llm_call carries no temperature", () => {
    const d = addNode(draft(), { id: "llm", kind: "llm_call" });
    for (const key of ["temperature", "top_p", "top_k"]) expect(config(d, "llm")).not.toHaveProperty(key);
    // The kind's other defaults still arrive: this is not "no defaults".
    expect(config(d, "llm").max_tokens).toBe(1024);
  });

  test("describe_node_kind reports no temperature in the defaults", () => {
    expect(describeKind("llm_call").defaults).not.toHaveProperty("temperature");
  });

  test("an explicit temperature is carried unchanged", () => {
    const d = addNode(draft(), { id: "llm", kind: "llm_call", config: { temperature: 0.2 } });
    expect(config(d, "llm").temperature).toBe(0.2);
  });
});
