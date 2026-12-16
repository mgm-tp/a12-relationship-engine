// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";

import { links } from "./links.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const OTHER_RELATIONSHIP_MODEL = "OtherRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const OTHER_ROLE = "other";

function makeLinkRef(
	id: string,
	relationshipModel: string,
	entities: readonly { role: string; docRef: string }[]
): Relationship.LinkRef {
	return { id, linkDescriptor: { relationshipModel, entities: [...entities] } };
}

function stateWith(documentGraph: DocumentGraph): object {
	const dataHolders = [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }];

	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.links (filtering)", () => {
	test("relationshipName alone excludes a link of another relationship model", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", OTHER_RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-2" },
							{ role: TARGET_ROLE, docRef: "tgt-2" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID, undefined, RELATIONSHIP_MODEL)(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
	});

	test("targetRole alone excludes a link whose entities carry no such role", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-2" },
							{ role: OTHER_ROLE, docRef: "tgt-2" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID, undefined, undefined, TARGET_ROLE)(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
	});

	test("sourceDocRef alone matches regardless of which role holds it", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "anchor" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", RELATIONSHIP_MODEL, [
							{ role: TARGET_ROLE, docRef: "anchor" },
							{ role: SOURCE_ROLE, docRef: "tgt-2" }
						])
					},
					"link-3": {
						linkRef: makeLinkRef("link-3", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-3" },
							{ role: TARGET_ROLE, docRef: "tgt-3" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID, "anchor")(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1", "link-2"]);
	});

	test("all three filters together", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "anchor" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "anchor" },
							{ role: OTHER_ROLE, docRef: "tgt-2" }
						])
					},
					"link-3": {
						linkRef: makeLinkRef("link-3", OTHER_RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "anchor" },
							{ role: TARGET_ROLE, docRef: "tgt-3" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID, "anchor", RELATIONSHIP_MODEL, TARGET_ROLE)(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
	});
});
