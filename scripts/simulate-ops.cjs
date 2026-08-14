// Simulate the plugin's mutate strategy against the host's real validation.
const { createRequire } = require("module");
const req = createRequire("F:/software/nvm-noinstall/v22.19.0/node_modules/@deepseek-ai/dsh/package.json");
const { Config } = req("@deepseek-ai/dsh-llm-pi-ai");

// The seam's applyPathOp (dsh-settings), copied verbatim.
function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function applyPathOp(section, op) {
  const [head, ...rest] = op.path;
  if (head === void 0) {
    if (op.op === "unset") return {};
    if (!isPlainObject(op.value)) throw new TypeError("root");
    return { ...op.value };
  }
  if (rest.length === 0) {
    if (op.op === "set") return { ...section, [head]: op.value };
    const { [head]: _removed, ...kept } = section;
    return kept;
  }
  const child = section[head];
  if (!isPlainObject(child)) {
    if (op.op === "unset") return section;
    return { ...section, [head]: applyPathOp({}, { ...op, path: rest }) };
  }
  return { ...section, [head]: applyPathOp(child, { ...op, path: rest }) };
}

// User layer as currently stored in the settings file (redacted shape).
const userLayer = {
  providers: {
    gpt: {
      displayName: "公司gpt",
      api: "openai-responses",
      baseURL: "https://hrouter.net/v1",
      models: [
        { id: "gpt-5.6-sol", name: "gpt-5.6-sol", contextWindow: 1000000 },
        { id: "gpt-5.6-terra", name: "gpt-5.6-terra", contextWindow: 1000000 }
      ]
    }
  }
};

// Case 1: set custom efforts on model 0 (whole-array leaf replacement).
const customEfforts = { off: null, minimal: "minimal", low: "low", medium: "medium", high: "high", xhigh: "xhigh", max: "max" };
const ops1 = [{ op: "set", path: ["providers", "gpt", "models"], value: userLayer.providers.gpt.models.map((m, i) => i === 0 ? { ...m, reasoningEfforts: customEfforts } : m) }];
const section1 = ops1.reduce(applyPathOp, userLayer);
try {
  Config(section1);
  console.log("case1 (custom set): OK", JSON.stringify(section1.providers.gpt.models[0].reasoningEfforts));
} catch (e) {
  console.log("case1 (custom set): FAIL", e.message);
}

// Case 2: unset (default mode) — rebuild without the field.
const ops2 = [{ op: "set", path: ["providers", "gpt", "models"], value: section1.providers.gpt.models.map((m, i) => i === 0 ? (({ reasoningEfforts, ...rest }) => rest)(m) : m) }];
const section2 = ops2.reduce(applyPathOp, section1);
try {
  Config(section2);
  console.log("case2 (unset): OK", JSON.stringify(section2.providers.gpt.models[0]));
} catch (e) {
  console.log("case2 (unset): FAIL", e.message);
}

// Case 3: non-reasoning (false).
const ops3 = [{ op: "set", path: ["providers", "gpt", "models"], value: section2.providers.gpt.models.map((m, i) => i === 0 ? { ...m, reasoningEfforts: false } : m) }];
const section3 = ops3.reduce(applyPathOp, section2);
try {
  Config(section3);
  console.log("case3 (false): OK");
} catch (e) {
  console.log("case3 (false): FAIL", e.message);
}

// Case 4: catalog route override (dict path traversal).
const catalogUser = { providers: { anthropic: { apiKeyEnv: "ANTHROPIC_API_KEY" } } };
const ops4 = [{ op: "set", path: ["providers", "anthropic", "modelOverrides", "claude-x", "reasoningEfforts"], value: { off: null, high: "high" } }];
const section4 = ops4.reduce(applyPathOp, catalogUser);
try {
  Config(section4);
  console.log("case4 (override): OK", JSON.stringify(section4.providers.anthropic.modelOverrides));
} catch (e) {
  console.log("case4 (override): FAIL", e.message);
}

// Case 5: old buggy array-index path would have failed schema (sanity check).
const ops5 = [{ op: "set", path: ["providers", "gpt", "models", "0", "reasoningEfforts"], value: { high: "high" } }];
const section5 = ops5.reduce(applyPathOp, userLayer);
try {
  Config(section5);
  console.log("case5 (old buggy path): unexpectedly OK");
} catch (e) {
  console.log("case5 (old buggy path): correctly rejected ->", e.message.slice(0, 120));
}
