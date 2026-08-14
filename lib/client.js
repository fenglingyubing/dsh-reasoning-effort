/**
 * dsh-plugin-reasoning-effort — browser half.
 *
 * Registers a `settings.section` page ("推理等级" / "Reasoning effort") that
 * edits the per-model reasoning-effort declarations of llm-pi-ai provider
 * routes. Once a model declares `reasoningEfforts`, the composer's model
 * picker offers that model an adjustable reasoning-effort menu.
 *
 * Data sources:
 *  - `settings.describe` → the llm-pi-ai namespace view (user layer for
 *    write targeting, revision for optimistic-concurrency fencing);
 *  - `llm.models` → the live registered-route catalog with the RESOLVED
 *    reasoning metadata (what the picker currently shows per model).
 * Writes go through `settings.mutate` path ops; the host adapter validates
 * every write (`settings-rejected` names the offending route/model).
 *
 * Bundle form: hand-authored `window.__ModuleLoader__.load` factory. Only
 * platform seed modules and registered roster bundles are required; every
 * import here is a runtime module-table id, never a bundled value.
 */
window.__ModuleLoader__.load({
  id: "dsh-plugin-reasoning-effort",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    var react = require("react");
    var reactJsx = require("react/jsx-runtime");
    var runtime = require("@deepseek-ai/dsh-client-runtime/client");
    var webReact = require("@deepseek-ai/dsh-client-web-react");
    var schemaForm = require("@deepseek-ai/dsh-client-schema-form");
    var primitives = require("@deepseek-ai/dsh-client-ui-primitives");

    var jsx = reactJsx.jsx;
    var jsxs = reactJsx.jsxs;
    var Fragment = reactJsx.Fragment;
    var useState = react.useState;
    var useEffect = react.useEffect;
    var getPath = schemaForm.getPath;
    var createSnapshotStore = runtime.createSnapshotStore;
    var bindSnapshotSelector = webReact.bindSnapshotSelector;
    var Button = primitives.Button;
    var Input = primitives.Input;
    var Menu = primitives.Menu;
    var IconChevronDownOutline14 = primitives.IconChevronDownOutline14;

    //#region styles
    var CSS = [
      ".dre-section{display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;padding:16px 20px}",
      ".dre-heading{font-size:15px;font-weight:600;line-height:22px;color:var(--dsw-alias-label-primary)}",
      ".dre-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}",
      ".dre-notice{font-size:13px;line-height:20px;color:var(--dsw-alias-state-warn-label);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;padding:12px 14px}",
      ".dre-error{font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}",
      ".dre-success{font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary)}",
      ".dre-card{display:flex;flex-direction:column;gap:10px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;padding:14px 16px}",
      ".dre-route-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
      ".dre-route-name{font-size:14px;font-weight:600;line-height:20px;color:var(--dsw-alias-label-primary)}",
      ".dre-chip{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:1px 8px;background:var(--dsw-alias-bg-module-platform)}",
      ".dre-route-controls{display:flex;flex-direction:column}",
      ".dre-row{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--dsw-alias-border-l2);padding:12px 0}",
      ".dre-rowText{flex-direction:column;flex:1;gap:2px;min-width:0;padding-right:24px;display:flex}",
      ".dre-rowTitle{color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}",
      ".dre-rowDesc{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}",
      ".dre-selectbtn{background:var(--dsw-alias-bg-module-platform);height:36px;font:inherit;color:var(--dsw-alias-label-primary);cursor:pointer;border:none;border-radius:18px;align-items:center;gap:8px;padding:0 14px;font-size:13px;line-height:20px;display:inline-flex;flex:none;white-space:nowrap}",
      ".dre-selectbtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}",
      ".dre-selectbtn:disabled{cursor:default;color:var(--dsw-alias-label-quaternary)}",
      ".dre-chevron{flex:none;color:var(--dsw-alias-label-tertiary)}",
      ".dre-route-controls .dre-actions{margin-top:12px}",
      ".dre-model{border-top:1px solid var(--dsw-alias-border-l2);padding-top:10px;display:flex;flex-direction:column;gap:8px}",
      ".dre-model-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}",
      ".dre-model-name{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}",
      ".dre-state{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}",
      ".dre-state-warn{color:var(--dsw-alias-state-warn-label)}",
      ".dre-state-ok{color:var(--dsw-alias-state-success-primary)}",
      ".dre-editor{display:flex;flex-direction:column;gap:8px;background:var(--dsw-alias-bg-layer-2);border-radius:10px;padding:10px 12px}",
      ".dre-modes{display:flex;gap:6px;flex-wrap:wrap}",
      ".dre-modebtn{font:inherit;font-size:12px;line-height:18px;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:3px 10px}",
      ".dre-modebtn:hover{background:var(--dsw-alias-interactive-bg-hover)}",
      ".dre-modebtn.dre-active{color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-button-primary-fill);border-color:transparent}",
      ".dre-levels{display:flex;flex-direction:column;gap:6px}",
      ".dre-level{display:flex;align-items:center;gap:8px}",
      ".dre-level-check{width:15px;height:15px;flex:none;cursor:pointer;accent-color:var(--dsw-alias-brand-primary)}",
      ".dre-level-label{display:flex;align-items:center;gap:6px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);min-width:132px;cursor:pointer}",
      ".dre-level-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}",
      ".dre-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
      ".dre-empty-model{padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2)}"
    ].join("");
    var CSS_TAG = "dsh-plugin-reasoning-effort/styles.css";
    if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(CSS_TAG) + "]") === null) {
      var tag = document.createElement("style");
      tag.dataset.plugin = "dsh-plugin-reasoning-effort";
      tag.dataset.pluginCss = CSS_TAG;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }
    //#endregion

    //#region constants
    /** Settings namespace the pi-ai adapter owns (`llm-pi-ai`). */
    var NS_SETTINGS = "llm-pi-ai";
    /** Every pi-ai thinking level a profile may declare, in escalation order. */
    var LEVELS = [
      { id: "off", needsWire: false },
      { id: "minimal", needsWire: true },
      { id: "low", needsWire: true },
      { id: "medium", needsWire: true },
      { id: "high", needsWire: true },
      { id: "xhigh", needsWire: true },
      { id: "max", needsWire: true }
    ];
    /** Reasoning-dispatch wire formats the profile schema accepts. */
    var THINKING_FORMATS = ["openai", "deepseek", "openrouter", "together", "zai", "qwen", "string-thinking", "ant-ling"];
    /** The only protocol whose models take the compat reasoning switches. */
    var COMPLETIONS_API = "openai-completions";
    function messageOf(error) {
      return error instanceof Error ? error.message : String(error);
    }
    function emptyLevels() {
      return LEVELS.map(function (level) {
        return { id: level.id, enabled: false, wire: "" };
      });
    }
    //#endregion

    //#region settings model helpers
    /**
     * Where one model's user-layer declaration lives. A route whose user layer
     * carries a `models` list stores the field inside that list's entry; every
     * other route (a catalog route the user only overrides) stores it under
     * `modelOverrides`, which the host accepts only when no `models` list is
     * configured. Returns undefined for the impossible case of a models list
     * without the model (defensive).
     *
     * NOTE: `settings.mutate` path ops cannot index into arrays — the seam's
     * `applyPathOp` only traverses plain objects and would replace the array
     * with an object keyed by the index. Hand-declared model edits therefore
     * replace the route's whole `models` array in one leaf-level `set` op
     * (see {@link modelReasoningOps}).
     * @param view - the llm-pi-ai namespace view.
     * @param route - provider route key.
     * @param modelId - model id.
     * @returns the edit target, or undefined when the model cannot be addressed.
     */
    function modelEditTarget(view, route, modelId) {
      var userModels = getPath(view.user, ["providers", route, "models"]);
      if (Array.isArray(userModels)) {
        var index = userModels.findIndex(function (entry) {
          return entry !== null && typeof entry === "object" && entry.id === modelId;
        });
        if (index >= 0) return { kind: "models", index: index };
        return void 0;
      }
      return { kind: "override" };
    }
    /** Current user-layer declaration for one model (dict | false | absent). */
    function currentModelDeclaration(view, route, modelId) {
      var target = modelEditTarget(view, route, modelId);
      if (target === void 0) return void 0;
      var userRoute = getPath(view.user, ["providers", route]);
      if (target.kind === "override") {
        return getPath(userRoute, ["modelOverrides", modelId, "reasoningEfforts"]);
      }
      var models = userRoute !== null && typeof userRoute === "object" ? userRoute.models : void 0;
      return Array.isArray(models) && models[target.index] !== null && typeof models[target.index] === "object" ? models[target.index].reasoningEfforts : void 0;
    }
    /**
     * Editor draft for one model, derived from its stored declaration.
     * `false` → non-reasoning; a dict → custom levels; absent → default.
     */
    function draftFromDeclaration(declaration) {
      if (declaration === false) return { mode: "non-reasoning", levels: emptyLevels() };
      if (declaration !== null && typeof declaration === "object" && declaration !== void 0) {
        return {
          mode: "custom",
          levels: LEVELS.map(function (level) {
            var wire = declaration[level.id];
            return {
              id: level.id,
              enabled: wire !== void 0,
              wire: wire === null ? "" : String(wire)
            };
          })
        };
      }
      return { mode: "default", levels: emptyLevels() };
    }
    /**
     * Validate a custom-levels draft against the host's rules: at least one
     * thinking level (beyond `off`) must be declared, and every enabled
     * thinking level must carry a non-empty wire value. Returns a localized
     * error key or undefined.
     */
    function customDraftError(t, draft) {
      var thinking = draft.levels.filter(function (level) {
        return level.enabled && level.id !== "off";
      });
      if (thinking.length === 0) return t("needThinkingLevel");
      for (var i = 0; i < thinking.length; i += 1) if (thinking[i].wire.trim() === "") return t("needWire");
      return void 0;
    }
    /**
     * Path ops for one model's declaration. `off` with an empty wire becomes
     * null ("supported, send nothing"); every other declared level sends its
     * wire spelling verbatim.
     *
     * Hand-declared models (inside the route's `models` array) cannot be
     * addressed element-wise: the seam's path application has no array
     * traversal, so the route's whole `models` array is rebuilt and replaced
     * in one leaf-level `set` op. Catalog routes use the `modelOverrides`
     * dict, which the seam traverses normally.
     */
    function modelReasoningOps(view, route, modelId, draft) {
      var target = modelEditTarget(view, route, modelId);
      if (target === void 0) throw new Error("model is not addressable in the route's user layer");
      var nextEfforts;
      if (draft.mode === "default") nextEfforts = void 0;
      else if (draft.mode === "non-reasoning") nextEfforts = false;
      else {
        nextEfforts = {};
        for (var i = 0; i < draft.levels.length; i += 1) {
          var level = draft.levels[i];
          if (!level.enabled) continue;
          nextEfforts[level.id] = level.id === "off" && level.wire.trim() === "" ? null : level.wire.trim();
        }
      }
      if (target.kind === "override") {
        var overridePath = ["providers", route, "modelOverrides", modelId, "reasoningEfforts"];
        return nextEfforts === void 0
          ? [{ op: "unset", path: overridePath }]
          : [{ op: "set", path: overridePath, value: nextEfforts }];
      }
      var userModels = getPath(view.user, ["providers", route, "models"]);
      var rebuilt = userModels.map(function (entry, index) {
        if (index !== target.index) return entry;
        var next = { ...entry };
        if (nextEfforts === void 0) delete next.reasoningEfforts;
        else next.reasoningEfforts = nextEfforts;
        return next;
      });
      return [{ op: "set", path: ["providers", route, "models"], value: rebuilt }];
    }
    /** Path ops for the route-level default effort (`reasoning`). */
    function routeReasoningOps(route, levelId) {
      var path = ["providers", route, "reasoning"];
      return levelId === void 0 ? [{ op: "unset", path: path }] : [{ op: "set", path: path, value: levelId }];
    }
    /** Path ops for the route-level compat switches (openai-completions only). */
    function routeCompatOps(route, thinkingFormat, supportsReasoningEffort) {
      var base = ["providers", route, "compat"];
      return [
        thinkingFormat === void 0
          ? { op: "unset", path: base.concat(["thinkingFormat"]) }
          : { op: "set", path: base.concat(["thinkingFormat"]), value: thinkingFormat },
        supportsReasoningEffort === void 0
          ? { op: "unset", path: base.concat(["supportsReasoningEffort"]) }
          : { op: "set", path: base.concat(["supportsReasoningEffort"]), value: supportsReasoningEffort }
      ];
    }
    /** The route-level controls a card edits, read from the user layer. */
    function routeDraft(view, route) {
      var userRoute = getPath(view.user, ["providers", route]);
      var compat = userRoute !== null && typeof userRoute === "object" && userRoute !== void 0 && userRoute.compat !== null && typeof userRoute.compat === "object" ? userRoute.compat : {};
      return {
        reasoning: userRoute !== null && typeof userRoute === "object" && typeof userRoute.reasoning === "string" ? userRoute.reasoning : void 0,
        thinkingFormat: typeof compat.thinkingFormat === "string" ? compat.thinkingFormat : void 0,
        supportsReasoningEffort: typeof compat.supportsReasoningEffort === "boolean" ? compat.supportsReasoningEffort : void 0
      };
    }
    function routeDraftsEqual(left, right) {
      return JSON.stringify(left) === JSON.stringify(right);
    }
    /**
     * Apply path ops through the settings wire and return the namespace's new
     * view (which carries the bumped revision).
     */
    async function mutateSettings(api, view, ops) {
      var response = await api.settings.mutate({
        ns: NS_SETTINGS,
        ops: ops,
        ...view === void 0 ? {} : { expectedRevision: view.revision }
      });
      if (!response.result.ok) throw new Error(response.result.error.message);
      return response.result.value;
    }
    //#endregion

    //#region controller
    /**
     * Section data controller: joins the llm-pi-ai settings view with the live
     * model catalog (the resolved reasoning metadata the picker reads).
     */
    function createController(api) {
      var store = createSnapshotStore({
        status: "idle",
        error: null,
        writable: false,
        settingsView: void 0,
        groups: [],
        failures: []
      });
      var generation = 0;
      async function load() {
        var gen = ++generation;
        store.update(function (state) {
          state.status = "loading";
          state.error = null;
        });
        var settingsResponse;
        var modelsResponse;
        try {
          var settled = await Promise.all([api.settings.describe({}), api.llm.models({})]);
          settingsResponse = settled[0];
          modelsResponse = settled[1];
        } catch (error) {
          if (gen !== generation) return;
          store.update(function (state) {
            state.status = "error";
            state.error = messageOf(error);
          });
          return;
        }
        if (gen !== generation) return;
        if (!settingsResponse.result.ok) {
          store.update(function (state) {
            state.status = "error";
            state.error = settingsResponse.result.error.message;
          });
          return;
        }
        if (!modelsResponse.result.ok) {
          store.update(function (state) {
            state.status = "error";
            state.error = modelsResponse.result.error.message;
          });
          return;
        }
        var view = settingsResponse.result.value.namespaces.find(function (candidate) {
          return candidate.ns === NS_SETTINGS;
        });
        store.update(function (state) {
          state.status = "ready";
          state.writable = settingsResponse.result.value.writable;
          state.settingsView = view;
          state.groups = modelsResponse.result.value.groups;
          state.failures = modelsResponse.result.value.failures;
        });
      }
      return { store: store, load: load };
    }
    /** Refetch only after the page's first load (no background fetches). */
    function refreshIfLoaded(controller) {
      if (controller.store.getSnapshot().status === "idle") return;
      controller.load();
    }
    //#endregion

    //#region model row
    /** Human state line for one model, from the resolved catalog metadata. */
    function modelStateText(model, t) {
      var reasoning = model.reasoning;
      if (reasoning === void 0 || reasoning.efforts.length === 0) return { text: t("state.noLevels"), tone: "warn" };
      var names = reasoning.efforts.map(function (effort) {
        return effort.name;
      }).join(" · ");
      var text = t("state.levels", { levels: names });
      if (reasoning.defaultEffort !== void 0) text += t("state.default", { effort: reasoning.defaultEffort });
      return { text: text, tone: "ok" };
    }
    function modeButton(mode, label, current, onClick) {
      return jsx("button", {
        type: "button",
        className: "dre-modebtn" + (current === mode ? " dre-active" : ""),
        onClick: onClick,
        children: label
      });
    }
    function ModelRow(props) {
      var { route, model, view, writable, api, t, onSaved } = props;
      var [open, setOpen] = useState(false);
      var [draft, setDraft] = useState(function () {
        return draftFromDeclaration(currentModelDeclaration(view, route, model.id));
      });
      var [busy, setBusy] = useState(false);
      var [error, setError] = useState(void 0);
      var [done, setDone] = useState(false);
      var state = modelStateText(model, t);
      var addressable = modelEditTarget(view, route, model.id) !== void 0;
      function toggleLevel(index) {
        setDraft(function (current) {
          var next = current.levels.map(function (level, i) {
            return i === index ? { ...level, enabled: !level.enabled } : level;
          });
          return { mode: "custom", levels: next };
        });
      }
      function editWire(index, value) {
        setDraft(function (current) {
          var next = current.levels.map(function (level, i) {
            return i === index ? { ...level, wire: value } : level;
          });
          return { mode: "custom", levels: next };
        });
      }
      function applyOpenaiPreset() {
        setDraft({
          mode: "custom",
          levels: LEVELS.map(function (level) {
            if (level.id === "off") return { id: level.id, enabled: true, wire: "" };
            return { id: level.id, enabled: true, wire: level.id };
          })
        });
      }
      async function save() {
        if (draft.mode === "custom") {
          var validation = customDraftError(t, draft);
          if (validation !== void 0) {
            setError(validation);
            return;
          }
        }
        setBusy(true);
        setError(void 0);
        setDone(false);
        try {
          var ops = modelReasoningOps(view, route, model.id, draft);
          var next = await mutateSettings(api, view, ops);
          onSaved(next);
          setDone(true);
        } catch (caught) {
          setError(messageOf(caught));
        } finally {
          setBusy(false);
        }
      }
      return jsxs("div", {
        className: "dre-model",
        children: [
          jsxs("div", {
            className: "dre-model-head",
            children: [
              jsx("span", {
                className: "dre-model-name",
                children: model.name || model.id
              }),
              jsxs("div", {
                className: "dre-actions",
                children: [
                  jsx("span", {
                    className: "dre-state" + (state.tone === "ok" ? " dre-state-ok" : state.tone === "warn" ? " dre-state-warn" : ""),
                    children: state.text
                  }),
                  writable && addressable && jsx(Button, {
                    variant: "outline",
                    size: "sm",
                    onClick: function () {
                      setOpen(function (current) {
                        return !current;
                      });
                    },
                    children: open ? t("cancel") : t("edit")
                  })
                ]
              })
            ]
          }),
          open && jsxs("div", {
            className: "dre-editor",
            children: [
              jsx("div", {
                className: "dre-modes",
                children: [
                  modeButton("default", t("mode.default"), draft.mode, function () {
                    setDraft({ mode: "default", levels: emptyLevels() });
                    setError(void 0);
                  }),
                  modeButton("non-reasoning", t("mode.nonReasoning"), draft.mode, function () {
                    setDraft({ mode: "non-reasoning", levels: emptyLevels() });
                    setError(void 0);
                  }),
                  modeButton("custom", t("mode.custom"), draft.mode, function () {
                    setDraft(function (current) {
                      return { mode: "custom", levels: current.levels };
                    });
                    setError(void 0);
                  })
                ]
              }),
              draft.mode === "custom" && jsxs(Fragment, {
                children: [
                  jsx("div", {
                    className: "dre-actions",
                    children: jsx(Button, {
                      variant: "outline",
                      size: "sm",
                      onClick: applyOpenaiPreset,
                      children: t("preset.openai")
                    })
                  }),
                  jsx("div", {
                    className: "dre-levels",
                    children: draft.levels.map(function (level, index) {
                      return jsxs("div", {
                        className: "dre-level",
                        key: level.id,
                        children: [
                          jsx("input", {
                            type: "checkbox",
                            className: "dre-level-check",
                            checked: level.enabled,
                            onChange: function () {
                              toggleLevel(index);
                            }
                          }),
                          jsx("label", {
                            className: "dre-level-label",
                            children: t("level." + level.id)
                          }),
                          level.enabled && jsx(Input, {
                            value: level.wire,
                            placeholder: t("wirePlaceholder"),
                            onChange: function (event) {
                              editWire(index, event.target.value);
                            }
                          }),
                          jsx("span", {
                            className: "dre-level-hint",
                            children: level.needsWire ? t("levelHint.other") : t("levelHint.off")
                          })
                        ]
                      });
                    })
                  })
                ]
              }),
              error !== void 0 && jsx("p", {
                className: "dre-error",
                role: "alert",
                children: error
              }),
              done && !error && jsx("p", {
                className: "dre-success",
                children: t("saved")
              }),
              jsxs("div", {
                className: "dre-actions",
                children: [
                  jsx(Button, {
                    variant: "primary",
                    size: "sm",
                    disabled: busy || !writable,
                    onClick: save,
                    children: busy ? t("saving") : t("save")
                  }),
                  jsx(Button, {
                    variant: "outline",
                    size: "sm",
                    onClick: function () {
                      setOpen(false);
                    },
                    children: t("cancel")
                  })
                ]
              })
            ]
          })
        ]
      });
    }
    //#endregion

    //#region choice dropdown
    /**
     * Harness-style dropdown: the primitives Menu over a capsule trigger button,
     * mirroring the agent-preset selector row (bg-module-platform pill + chevron).
     * The first entry is always the localized "not configured" choice, mapped
     * back to `undefined`.
     */
    function ChoiceDropdown(props) {
      var { value, options, placeholderLabel, onChange } = props;
      var [open, setOpen] = useState(false);
      var selected = value === void 0 ? "" : String(value);
      var currentLabel = placeholderLabel;
      for (var i = 0; i < options.length; i += 1) if (options[i].id === selected) {
        currentLabel = options[i].label;
        break;
      }
      var items = [{ id: "", label: placeholderLabel }].concat(options.map(function (option) {
        return { id: option.id, label: option.label };
      }));
      return jsx(Menu, {
        open: open,
        onClose: function () {
          setOpen(false);
        },
        items: items,
        selectedId: selected,
        onSelect: function (id) {
          setOpen(false);
          onChange(id === "" ? void 0 : id);
        },
        align: "end",
        portal: true,
        anchor: jsxs("button", {
          type: "button",
          className: "dre-selectbtn",
          "aria-haspopup": "menu",
          "aria-expanded": open,
          onClick: function () {
            setOpen(!open);
          },
          children: [currentLabel, jsx(IconChevronDownOutline14, { className: "dre-chevron" })]
        })
      });
    }
    //#endregion

    //#region route card
    function RouteCard(props) {
      var { route, profile, group, failure, view, writable, api, t, onSaved } = props;
      var [draft, setDraft] = useState(function () {
        return routeDraft(view, route);
      });
      var [busy, setBusy] = useState(false);
      var [error, setError] = useState(void 0);
      var [done, setDone] = useState(false);
      var protocol = typeof profile.api === "string" ? profile.api : void 0;
      var showsCompat = protocol === COMPLETIONS_API;
      var storedDraft = routeDraft(view, route);
      var dirty = !routeDraftsEqual(draft, storedDraft);
      var displayName = typeof profile.displayName === "string" && profile.displayName.length > 0 ? profile.displayName : route;
      async function saveRoute() {
        setBusy(true);
        setError(void 0);
        setDone(false);
        try {
          var ops = routeReasoningOps(route, draft.reasoning).concat(
            showsCompat ? routeCompatOps(route, draft.thinkingFormat, draft.supportsReasoningEffort) : []
          );
          var next = await mutateSettings(api, view, ops);
          onSaved(next);
          setDone(true);
        } catch (caught) {
          setError(messageOf(caught));
        } finally {
          setBusy(false);
        }
      }
      var models = group === void 0 ? [] : group.models;
      return jsxs("div", {
        className: "dre-card",
        children: [
          jsxs("div", {
            className: "dre-route-head",
            children: [
              jsx("span", {
                className: "dre-route-name",
                children: displayName
              }),
              jsx("span", {
                className: "dre-chip",
                children: route
              }),
              protocol !== void 0 && jsx("span", {
                className: "dre-chip",
                children: protocol
              })
            ]
          }),
          writable && jsxs("div", {
            className: "dre-route-controls",
            children: [
              jsxs("div", {
                className: "dre-row",
                children: [
                  jsxs("div", {
                    className: "dre-rowText",
                    children: [
                      jsx("span", {
                        className: "dre-rowTitle",
                        children: t("routeDefaultTitle")
                      }),
                      jsx("span", {
                        className: "dre-rowDesc",
                        children: t("routeDefaultHint")
                      })
                    ]
                  }),
                  jsx(ChoiceDropdown, {
                    value: draft.reasoning,
                    placeholderLabel: t("unset"),
                    options: LEVELS.map(function (level) {
                      return { id: level.id, label: t("level." + level.id) };
                    }),
                    onChange: function (next) {
                      setDraft(function (current) {
                        return { ...current, reasoning: next };
                      });
                    }
                  })
                ]
              }),
              showsCompat && jsxs("div", {
                className: "dre-row",
                children: [
                  jsxs("div", {
                    className: "dre-rowText",
                    children: [
                      jsx("span", {
                        className: "dre-rowTitle",
                        children: t("compatThinkingFormatTitle")
                      }),
                      jsx("span", {
                        className: "dre-rowDesc",
                        children: t("compatThinkingFormatHint")
                      })
                    ]
                  }),
                  jsx(ChoiceDropdown, {
                    value: draft.thinkingFormat,
                    placeholderLabel: t("unset"),
                    options: THINKING_FORMATS.map(function (format) {
                      return { id: format, label: format };
                    }),
                    onChange: function (next) {
                      setDraft(function (current) {
                        return { ...current, thinkingFormat: next };
                      });
                    }
                  })
                ]
              }),
              showsCompat && jsxs("div", {
                className: "dre-row",
                children: [
                  jsxs("div", {
                    className: "dre-rowText",
                    children: [
                      jsx("span", {
                        className: "dre-rowTitle",
                        children: t("compatSupportsReasoningEffortTitle")
                      }),
                      jsx("span", {
                        className: "dre-rowDesc",
                        children: t("compatSupportsReasoningEffortHint")
                      })
                    ]
                  }),
                  jsx(ChoiceDropdown, {
                    value: draft.supportsReasoningEffort === void 0 ? void 0 : String(draft.supportsReasoningEffort),
                    placeholderLabel: t("unset"),
                    options: [
                      { id: "true", label: t("true") },
                      { id: "false", label: t("false") }
                    ],
                    onChange: function (next) {
                      setDraft(function (current) {
                        return { ...current, supportsReasoningEffort: next === void 0 ? void 0 : next === "true" };
                      });
                    }
                  })
                ]
              }),
              error !== void 0 && jsx("p", {
                className: "dre-error",
                role: "alert",
                children: error
              }),
              done && !error && jsx("p", {
                className: "dre-success",
                children: t("saved")
              }),
              jsxs("div", {
                className: "dre-actions",
                children: [
                  jsx(Button, {
                    variant: "primary",
                    size: "sm",
                    disabled: busy || !writable || !dirty,
                    onClick: saveRoute,
                    children: busy ? t("saving") : t("saveRoute")
                  })
                ]
              })
            ]
          }),
          failure !== void 0 && jsx("p", {
            className: "dre-state dre-state-warn dre-empty-model",
            children: t("state.notRegistered", { message: failure.message })
          }),
          models.map(function (model) {
            return jsx(ModelRow, {
              key: model.id,
              route: route,
              model: model,
              view: view,
              writable: writable,
              api: api,
              t: t,
              onSaved: onSaved
            });
          })
        ]
      });
    }
    //#endregion

    //#region section
    function ReasoningSection(props) {
      var { controller, useSnapshot, api, t, loopback } = props;
      var state = useSnapshot(function (snapshot) {
        return snapshot;
      });
      useEffect(function () {
        controller.load();
      }, [controller]);
      function handleSaved(nextView) {
        controller.store.update(function (snapshot) {
          snapshot.settingsView = nextView;
        });
        controller.load();
      }
      if (state.status === "idle" || (state.status === "loading" && state.settingsView === void 0)) {
        return jsx("div", {
          className: "dre-section",
          children: jsx("p", {
            className: "dre-hint",
            children: t("loading")
          })
        });
      }
      var view = state.settingsView;
      if (view === void 0) {
        if (state.status === "error") {
          return jsxs("div", {
            className: "dre-section",
            children: [
              jsx("p", {
                className: "dre-error",
                role: "alert",
                children: t("loadError", { message: state.error ?? "" })
              }),
              jsx("div", {
                className: "dre-actions",
                children: jsx(Button, {
                  variant: "outline",
                  size: "sm",
                  onClick: function () {
                    controller.load();
                  },
                  children: t("retry")
                })
              })
            ]
          });
        }
        return jsx("div", {
          className: "dre-section",
          children: jsx("p", {
            className: "dre-notice",
            children: t("noNamespace")
          })
        });
      }
      if (!loopback) return jsx("div", {
        className: "dre-section",
        children: jsx("p", {
          className: "dre-notice",
          children: t("notLoopback")
        })
      });
      var providers = view.value !== null && typeof view.value === "object" ? view.value.providers : void 0;
      var routes = providers !== null && typeof providers === "object" && providers !== void 0 ? Object.keys(providers) : [];
      return jsxs("div", {
        className: "dre-section",
        children: [
          jsx("h2", {
            className: "dre-heading",
            children: t("title")
          }),
          jsx("p", {
            className: "dre-hint",
            children: t("hint")
          }),
          state.status === "error" && jsx("p", {
            className: "dre-error",
            role: "alert",
            children: t("loadError", { message: state.error ?? "" })
          }),
          !state.writable && jsx("p", {
            className: "dre-notice",
            children: t("readOnly")
          }),
          routes.length === 0 && jsx("p", {
            className: "dre-notice",
            children: t("empty")
          }),
          routes.map(function (route) {
            var profile = providers[route];
            var group = state.groups.find(function (candidate) {
              return candidate.id === route;
            });
            var failure = state.failures.find(function (candidate) {
              return candidate.id === route;
            });
            return jsx(RouteCard, {
              key: route,
              route: route,
              profile: profile !== null && typeof profile === "object" ? profile : {},
              group: group,
              failure: failure,
              view: view,
              writable: state.writable,
              api: api,
              t: t,
              onSaved: handleSaved
            });
          })
        ]
      });
    }
    //#endregion

    //#region dictionaries
    /** Dictionary namespace owned by this plugin. */
    var NS = "reasoning-effort";
    var zh = {
      "nav": "推理等级",
      "title": "第三方模型推理等级",
      "hint": "为通过「模型」页接入的第三方模型（llm-pi-ai 提供方）声明可选的推理等级。保存后，输入框的模型选择器会为这些模型显示可调整的「推理等级」菜单。",
      "loading": "读取配置中…",
      "loadError": "读取配置失败：{message}",
      "retry": "重试",
      "notLoopback": "推理等级配置仅在本地连接（127.0.0.1）下可用。",
      "noNamespace": "当前部署未挂载 llm-pi-ai 适配器，没有可配置的第三方模型。",
      "empty": "还没有接入任何第三方模型。请先在「模型」设置中添加提供方。",
      "readOnly": "配置文件为只读模式，只能查看当前状态。",
      "unset": "不配置",
      "true": "是",
      "false": "否",
      "routeDefaultTitle": "默认推理等级",
      "routeDefaultHint": "该路由所有推理模型的默认等级；某个模型不支持时自动忽略。",
      "compatThinkingFormatTitle": "推理参数方言",
      "compatThinkingFormatHint": "OpenAI 兼容端点无法自动识别时选择；仅 openai-completions 协议需要。",
      "compatSupportsReasoningEffortTitle": "支持 reasoning_effort 参数",
      "compatSupportsReasoningEffortHint": "OpenAI 兼容端点是否接受该字段；仅 openai-completions 协议需要。",
      "state.noLevels": "未提供推理等级",
      "state.levels": "推理等级：{levels}",
      "state.default": "，默认 {effort}",
      "state.notRegistered": "该路由的模型目录读取失败：{message}",
      "edit": "配置",
      "mode.default": "默认（不配置）",
      "mode.nonReasoning": "非推理模型",
      "mode.custom": "自定义等级",
      "level.off": "Off（不思考）",
      "level.minimal": "Minimal",
      "level.low": "Low",
      "level.medium": "Medium",
      "level.high": "High",
      "level.xhigh": "Xhigh",
      "level.max": "Max",
      "levelHint.off": "留空 = 不发送参数（关闭思考）；也可填写线上拼写。",
      "levelHint.other": "该等级发送的线上参数值（例如 reasoning_effort 的取值）。",
      "wirePlaceholder": "线上参数值",
      "preset.openai": "填入 OpenAI 标准值",
      "needThinkingLevel": "至少声明一个思考等级（Off 之外的等级）。",
      "needWire": "除 Off 外，每个启用的等级都必须填写线上参数值。",
      "save": "保存",
      "saveRoute": "保存路由设置",
      "saving": "保存中…",
      "cancel": "取消",
      "saved": "已保存"
    };
    var en = {
      "nav": "Reasoning effort",
      "title": "Third-party model reasoning effort",
      "hint": "Declare the selectable reasoning levels of the third-party models added on the Models page (llm-pi-ai providers). Once saved, the composer's model picker offers an adjustable reasoning-effort menu for these models.",
      "loading": "Loading configuration…",
      "loadError": "Could not load configuration: {message}",
      "retry": "Retry",
      "notLoopback": "Reasoning-effort configuration is only available on loopback connections (127.0.0.1).",
      "noNamespace": "This deployment does not mount the llm-pi-ai adapter, so there are no third-party models to configure.",
      "empty": "No third-party models yet. Add a provider on the Models settings page first.",
      "readOnly": "The configuration file is read-only; showing current state only.",
      "unset": "Not configured",
      "true": "Yes",
      "false": "No",
      "routeDefaultTitle": "Default reasoning effort",
      "routeDefaultHint": "The default level for every reasoning model on this route; silently ignored by models that do not support it.",
      "compatThinkingFormatTitle": "Thinking format",
      "compatThinkingFormatHint": "Choose when an OpenAI-compatible endpoint cannot be auto-detected; openai-completions protocol only.",
      "compatSupportsReasoningEffortTitle": "Supports reasoning_effort",
      "compatSupportsReasoningEffortHint": "Whether the OpenAI-compatible endpoint accepts the field; openai-completions protocol only.",
      "state.noLevels": "Provides no reasoning levels",
      "state.levels": "Reasoning levels: {levels}",
      "state.default": ", default {effort}",
      "state.notRegistered": "Could not read this route's model catalog: {message}",
      "edit": "Configure",
      "mode.default": "Default (not configured)",
      "mode.nonReasoning": "Non-reasoning model",
      "mode.custom": "Custom levels",
      "level.off": "Off (no thinking)",
      "level.minimal": "Minimal",
      "level.low": "Low",
      "level.medium": "Medium",
      "level.high": "High",
      "level.xhigh": "Xhigh",
      "level.max": "Max",
      "levelHint.off": "Leave empty to send no parameter (thinking off); a wire spelling is also accepted.",
      "levelHint.other": "The wire value sent for this level (e.g. the reasoning_effort value).",
      "wirePlaceholder": "Wire value",
      "preset.openai": "Fill standard OpenAI values",
      "needThinkingLevel": "Declare at least one thinking level (a level other than Off).",
      "needWire": "Every enabled level except Off needs a wire value.",
      "save": "Save",
      "saveRoute": "Save route settings",
      "saving": "Saving…",
      "cancel": "Cancel",
      "saved": "Saved"
    };
    //#endregion

    //#region plugin
    /** Required services (cordis fiber inject), mirroring ui-settings-models. */
    var inject = ["slots", "locale", "connection", "remote"];
    /**
     * Register the Reasoning-effort settings section once the
     * `settings.section` slot declaration is on the ledger, wire its store to
     * the connection, and keep it fresh on pushed invalidations.
     * @param ctx - client root context.
     */
    function apply(ctx) {
      ctx.effect(function () {
        ctx.locale.register(NS, { zh: zh, en: en });
      }, "reasoning-effort: copy dictionaries");
      var connection = ctx.get("connection");
      var controller = createController(connection.api);
      var useSnapshot = bindSnapshotSelector(controller.store);
      var t = ctx.locale.bind(NS);
      var injected = function () {
        return {
          controller: controller,
          useSnapshot: useSnapshot,
          api: connection.api,
          t: t,
          loopback: connection.isLoopback
        };
      };
      ctx.effect(function () {
        var disposers = [
          ctx.remote.$on("settings/document-updated", function () {
            refreshIfLoaded(controller);
          }),
          ctx.remote.$on("llm/adapters-updated", function () {
            refreshIfLoaded(controller);
          }),
          ctx.on("connection/reset", function () {
            refreshIfLoaded(controller);
          })
        ];
        return function () {
          for (var i = 0; i < disposers.length; i += 1) disposers[i]();
        };
      }, "reasoning-effort: pushed invalidations");
      ctx.slots.inject("settings.section", function () {
        return ctx.slots.register({
          name: "settings.section",
          id: "reasoning-effort",
          order: 11,
          label: function () {
            return t("nav");
          },
          inject: injected
        }, ReasoningSection);
      });
    }
    //#endregion

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  }
});
