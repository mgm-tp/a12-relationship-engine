// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { Activity, ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { Changelog, DocumentGraph } from "../state.js";
import * as toCddModule from "../utils/toCdd.js";

import { handleAddChangelogs } from "./addChangeLog.js";

const CDM_NAME = "TestCDM";
const ROOT_DOC_REF = "root";

interface TestPayload extends RelationshipEngineActions.Commands.AddChangeLogsPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

function docChanged(value: string, overrides: Partial<Changelog.DocChanged.FieldPatch> = {}): Changelog.Change {
	return {
		kind: "docChanged",
		documentModelName: "RootModel",
		docRef: ROOT_DOC_REF,
		path: [{ elementName: "field", index: 1 }],
		value,
		...overrides
	};
}

/** The default holder, plus the two the reducer folds changes into. */
function dataHolders(): Activity.DataHolder[] {
	const changelogHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
		descriptor: { type: "changelog", feature: "relationship" },
		data: { changes: [], checkpoints: [] },
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};

	const documentGraphHolder: RelationshipEngineDataHolder.DocumentGraphDataHolder = {
		descriptor: { type: "document_graph", feature: "relationship" },
		data: {
			documents: {
				byDocRef: {
					[ROOT_DOC_REF]: {
						docRef: ROOT_DOC_REF,
						document: {},
						documentModelName: "RootModel",
						loadingState: "loaded"
					}
				}
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		} satisfies DocumentGraph,
		slices: { cdmName: CDM_NAME } as RelationshipEngineDataHolder.DocumentGraphDataHolder["slices"],
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};

	return [defaultDataHolder(), changelogHolder, documentGraphHolder];
}

function defaultDataHolder(): Activity.DataHolder {
	return {
		descriptor: { instance: ROOT_DOC_REF },
		data: { document: undefined },
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	} as unknown as Activity.DataHolder;
}

/** `applyDocChanged` looks a model up by name; the CDD guard looks one up by `cdmName`. */
function documentModel(id: string, fields: readonly string[] = []): ReferencedModel.Instance {
	return {
		loadingState: "loaded",
		model: {
			header: { id, modelType: "document" },
			content: {
				modelRoot: {
					type: "Group",
					id: "root",
					name: "root",
					repeatability: 1,
					elements: fields.map((name) => ({
						type: "Field",
						id: `field_${name}`,
						name,
						Field: { fieldType: { type: "StringType" } }
					}))
				}
			}
		}
	} as unknown as ReferencedModel.Instance;
}

const MODELS_IN_SCENE = [documentModel(CDM_NAME), documentModel("RootModel", ["field"])];

function add(changes: Changelog.Change[], holders = dataHolders()): Activity.DataHolder[] {
	const action: Action<TestPayload> = {
		type: "RelationshipEngine/Command/ADD_CHANGE_LOGS",
		payload: {
			activityId: "activity",
			changes,
			modelsInScene: MODELS_IN_SCENE,
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};

	return handleAddChangelogs(holders, action, holders[0]);
}

function graphOf(holders: Activity.DataHolder[]): RelationshipEngineDataHolder.DocumentGraphDataHolder {
	const holder = holders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance);

	if (!holder) {
		throw new Error("Expected a DocumentGraphDataHolder in the result");
	}

	return holder;
}

function changelogOf(holders: Activity.DataHolder[]): RelationshipEngineDataHolder.ChangelogDataHolder {
	const holder = holders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!holder) {
		throw new Error("Expected a ChangelogDataHolder in the result");
	}

	return holder;
}

/** Mocked: this suite counts the calls, not what `toCdd` builds. */
let toCdd: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	toCdd = vi.spyOn(toCddModule, "toCdd").mockReturnValue({ built: true });
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("handleAddChangelogs", () => {
	test("appends the whole batch, in order", () => {
		const result = add([docChanged("a"), docChanged("b"), docChanged("c")]);

		expect(changelogOf(result).data.changes.map((c) => (c as Changelog.DocChanged.FieldPatch).value)).toEqual([
			"a",
			"b",
			"c"
		]);
	});

	// The one part that must stay sequential, so the last write to a path wins.
	test("folds every entry of the batch into the document graph, in order", () => {
		const result = add([docChanged("a"), docChanged("b"), docChanged("c")]);
		const root = graphOf(result).data.documents.byDocRef[ROOT_DOC_REF];

		expect(root).toMatchObject({ document: { field: "c" } });
		expect(graphOf(result).data.changelogIndex).toBe(3);
	});

	test("keeps dirty set once an earlier batch raised it", () => {
		const holders = dataHolders();
		const dirtied = add([docChanged("typed")], holders);

		expect(changelogOf(add([docChanged("x", { computed: true })], dirtied)).dirty).toBe(true);
	});

	test("stays clean for a batch the computation wrote", () => {
		const result = add([docChanged("a", { computed: true }), docChanged("b", { computed: true })]);

		expect(changelogOf(result).dirty).toBe(false);
	});

	test("turns dirty when any entry in the batch was typed", () => {
		const result = add([docChanged("a", { computed: true }), docChanged("b")]);

		expect(changelogOf(result).dirty).toBe(true);
	});

	// Rebuilding it per change would throw away every result but the last.
	test("builds the composed document once per batch, not once per change", () => {
		add([docChanged("a"), docChanged("b"), docChanged("c"), docChanged("d")]);

		expect(toCdd).toHaveBeenCalledTimes(1);
	});

	test("leaves the holders untouched for an empty batch", () => {
		const holders = dataHolders();

		expect(add([], holders)).toBe(holders);
	});
});
