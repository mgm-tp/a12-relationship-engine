// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors, type Changelog, type DocumentGraph } from "../../../../store/index.js";

import { resolveSeedFromParent } from "./resolveSeedFromParent.js";

const ACTIVITY_ID = "child";
const CDM_NAME = "NaturalPersonCDM";
const CHILD_DOC_REF = "NaturalPerson_NEW_1";
const PARENT_INSTANCE = "Contract/4298";
const RELATIONSHIP = "CoInsurer";
const INHERITED_LINK_ID = "__NEW__/CoInsurer/3";

const CDM_STUB = {
	content: {
		modelRoot: {
			type: "Group",
			id: "root",
			name: "root",
			repeatability: 1,
			elements: [
				{
					type: "Group",
					id: "group_CoInsurer",
					name: "CoInsurer",
					repeatability: 1,
					annotations: [
						{ name: "cdm.relationship", value: RELATIONSHIP },
						{ name: "cdm.sourceRole", value: "businessPartner" },
						{ name: "cdm.targetRole", value: "contract" },
						{ name: "cdm.targetDocumentModel", value: "Contract_Dm" }
					],
					elements: []
				}
			]
		}
	}
} as never;

/** The link `initDataHolders` synthesizes from the descriptor — it exists in no graph, only here. */
const inheritedLinkAdded: Changelog.LinkAdded = {
	kind: "linkAdded",
	linkId: INHERITED_LINK_ID,
	linkRef: {
		id: INHERITED_LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP,
			entities: [
				{ role: "contract", docRef: PARENT_INSTANCE },
				{ role: "businessPartner", docRef: CHILD_DOC_REF }
			]
		}
	},
	inherited: true
};

/** The parent's graph: it holds its own document, but nothing pointing at the not-yet-saved child. */
function mockParentContext(): void {
	const parentDocumentGraph: DeepPartial<DocumentGraph> = {
		documents: {
			byDocRef: {
				[PARENT_INSTANCE]: {
					docRef: PARENT_INSTANCE,
					document: { type: "german", fee: 1200 },
					documentModelName: "Contract_Dm",
					loadingState: "loaded"
				}
			}
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};

	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => ({
		changelog: { changes: [], checkpoints: [] },
		rootDocRef: PARENT_INSTANCE,
		documentGraph: parentDocumentGraph as DocumentGraph,
		thumbnails: undefined
	}));
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({
		instance: CHILD_DOC_REF,
		model: "NaturalPerson_Dm",
		parentInstance: PARENT_INSTANCE,
		parentRelationshipName: RELATIONSHIP,
		parentRelationshipRole: "contract"
	}));
	vi.spyOn(ClientModelSelectors, "modelByName").mockReturnValue(() => CDM_STUB);
}

function mockChildChangelog(changes: Changelog.Change[]): void {
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes, checkpoints: [] }));
}

async function seed(): Promise<DocumentGraph | undefined> {
	const result = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID, cdmName: CDM_NAME }).run();

	return result.returnValue?.documentGraph;
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.resolveSeedFromParent create branch", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	// The walk cannot reach the parent here: nothing in its graph points at the not-yet-saved child.
	it("seeds the parent document named by the descriptor, which no model can name", async () => {
		mockParentContext();
		mockChildChangelog([inheritedLinkAdded]);

		const entry = (await seed())?.documents.byDocRef[PARENT_INSTANCE];

		expect(entry?.loadingState).toBe("loaded");
		expect(entry?.loadingState === "loaded" && entry.document).toEqual({ type: "german", fee: 1200 });
	});

	// The seed replaces the graph `initDataHolders` built, so the link it synthesized survives only here.
	it("restores the inherited link, which lives in the child's changelog alone", async () => {
		mockParentContext();
		mockChildChangelog([inheritedLinkAdded]);

		const documentGraph = await seed();

		expect(documentGraph?.links.byId[INHERITED_LINK_ID]?.linkRef).toEqual(inheritedLinkAdded.linkRef);
		expect(documentGraph?.links.linkIdsByDocId[PARENT_INSTANCE]).toEqual([INHERITED_LINK_ID]);
		expect(documentGraph?.links.linkIdsByDocId[CHILD_DOC_REF]).toEqual([INHERITED_LINK_ID]);
	});

	it("leaves the links empty when the child declares no inherited link", async () => {
		mockParentContext();
		mockChildChangelog([]);

		expect(await seed()).toMatchObject({ links: { byId: {} } });
	});
});
