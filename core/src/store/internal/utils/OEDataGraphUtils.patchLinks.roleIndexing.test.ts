/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { it, expect, describe } from "vitest";

import type { Relationship, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DataGraph as OEDataGraph } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { ChangelogSelectors } from "../selectors/changelog.js";

import { OEDataGraphUtils } from "./OEDataGraphUtils.js";

function characteristic(role: string, documentModel: string) {
	return { role, documentModel, ordered: false, linkConstraints: { multiplicity: { unbounded: true } } };
}

function model(relationship: string, roleA: string, roleB: string): RelationshipModel {
	return {
		header: { id: relationship, modelType: "relationship", modelVersion: "1" },
		content: {
			duplicatesAllowed: false,
			linkDocumentModel: `${relationship}Link`,
			entityCharacteristics: [characteristic(roleA, "ModelA"), characteristic(roleB, "ModelB")]
		}
	} as RelationshipModel;
}

function freshGraph(): OEDataGraph {
	return { documents: [], links: { linksBySourceId: {}, documentsById: {} } };
}

function addedLink(
	relationship: string,
	linkId: string,
	linkDocument: object | undefined,
	entities: Relationship.LinkEntitySpec[]
): ChangelogSelectors.AddedLinkDetail {
	return {
		linkId,
		linkDocument,
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: relationship, entities } }
	};
}

function readSide(graph: OEDataGraph, sourceDocRef: string, relationship: string, role: string, linkId: string) {
	return graph.links?.linksBySourceId[sourceDocRef]?.[relationship]?.[role]?.linkEntries?.[linkId];
}

function childEntry(graph: OEDataGraph, sourceDocRef: string, relationship: string, role: string, linkId: string) {
	return graph.links?.linksBySourceId[sourceDocRef]?.[relationship]?.[role]?.childEntries?.[linkId];
}

function seededLinkEntry(sourceDocRef: string, relationship: string, role: string, linkId: string): OEDataGraph {
	const entry = { linkId, targetDocRef: sourceDocRef, documentModelName: "ModelB" };
	const links = {
		linksBySourceId: { [sourceDocRef]: { [relationship]: { [role]: { linkEntries: { [linkId]: entry } } } } },
		documentsById: {}
	};

	return { documents: [], links };
}

const productBrandModel = model("ProductBrand", "Product", "Brand");
const coInsurerModel = model("CoInsurer", "contract", "businessPartner");

describe("com.mgmtp.a12.relationshipengine-core.store.utils.OEDataGraphUtils.patchLinks (role indexing)", () => {
	it("nonCDM/counterpart-declaring: LINK lands under own AND counterpart role; CHILD stays on targetRole", () => {
		const added = addedLink("ProductBrand", "__NEW__/ProductBrand/1", { some: "field" }, [
			{ role: "Product", docRef: "productDoc1" },
			{ role: "Brand", docRef: "brandDoc1" }
		]);
		const result = OEDataGraphUtils.patchLinks(freshGraph(), [added], "Brand", productBrandModel);

		expect(readSide(result, "brandDoc1", "ProductBrand", "Product", added.linkId)?.targetDocRef).toBe(added.linkId);
		expect(readSide(result, "brandDoc1", "ProductBrand", "Brand", added.linkId)?.targetDocRef).toBe(added.linkId);
		expect(childEntry(result, "brandDoc1", "ProductBrand", "Brand", added.linkId)?.targetDocRef).toBe("brandDoc1");
	});

	it("CDM/own-role-declaring: LINK lands under own AND counterpart role; CHILD stays on targetRole (CDM regression tripwire)", () => {
		const added = addedLink("CoInsurer", "__NEW__/CoInsurer/1", { some: "field" }, [
			{ role: "contract", docRef: "contractDoc1" },
			{ role: "businessPartner", docRef: "bpDoc1" }
		]);
		const result = OEDataGraphUtils.patchLinks(freshGraph(), [added], "businessPartner", coInsurerModel);

		expect(readSide(result, "bpDoc1", "CoInsurer", "businessPartner", added.linkId)?.targetDocRef).toBe(added.linkId);
		expect(readSide(result, "bpDoc1", "CoInsurer", "contract", added.linkId)?.targetDocRef).toBe(added.linkId);
		expect(childEntry(result, "bpDoc1", "CoInsurer", "businessPartner", added.linkId)?.targetDocRef).toBe("bpDoc1");
	});

	it("does not clobber a pre-seeded entry under a different docRef for the same relationship/role", () => {
		const seeded = seededLinkEntry("otherBpDoc", "CoInsurer", "businessPartner", "existingLink");
		const added = addedLink("CoInsurer", "__NEW__/CoInsurer/2", { some: "field" }, [
			{ role: "contract", docRef: "contractDoc2" },
			{ role: "businessPartner", docRef: "bpDoc2" }
		]);
		const result = OEDataGraphUtils.patchLinks(seeded, [added], "businessPartner", coInsurerModel);

		expect(readSide(result, "otherBpDoc", "CoInsurer", "businessPartner", "existingLink")?.targetDocRef).toBe(
			"otherBpDoc"
		);
	});

	it("skip paths (no matching entity / missing entityCharacteristics / empty addedLinks) and self-referential dedup", () => {
		const skipped = addedLink("CoInsurer", "__NEW__/CoInsurer/4", undefined, [{ role: "contract", docRef: "c4" }]);
		const skippedGraph = OEDataGraphUtils.patchLinks(freshGraph(), [skipped], "businessPartner", coInsurerModel);

		expect(skippedGraph.links?.linksBySourceId).toEqual({});

		const graph = freshGraph();
		const otherRole = addedLink("CoInsurer", "__NEW__/CoInsurer/5", { some: "field" }, [
			{ role: "contract", docRef: "c5" },
			{ role: "businessPartner", docRef: "bp5" }
		]);

		expect(OEDataGraphUtils.patchLinks(graph, [otherRole], "otherRole", coInsurerModel)).toBe(graph);
		expect(OEDataGraphUtils.patchLinks(graph, [], "businessPartner", coInsurerModel)).toBe(graph);

		const selfReferential = addedLink("CoInsurer", "__NEW__/CoInsurer/3", { some: "field" }, [
			{ role: "businessPartner", docRef: "bpDoc3" },
			{ role: "businessPartner", docRef: "bpDoc3b" }
		]);
		const selfResult = OEDataGraphUtils.patchLinks(freshGraph(), [selfReferential], "businessPartner", coInsurerModel);

		expect(Object.keys(selfResult.links?.linksBySourceId["bpDoc3"]?.["CoInsurer"] ?? {})).toEqual(["businessPartner"]);
	});

	it("registers each added link's document exactly once, keeps them under their own entries, and skips LINK writes without a linkDocument", () => {
		const first = addedLink("CoInsurer", "__NEW__/CoInsurer/8", { some: "field" }, [
			{ role: "contract", docRef: "c8" },
			{ role: "businessPartner", docRef: "bp8" }
		]);
		const second = addedLink("CoInsurer", "__NEW__/CoInsurer/9", { some: "field" }, [
			{ role: "contract", docRef: "c8" },
			{ role: "businessPartner", docRef: "bp9" }
		]);
		const noDoc = addedLink("CoInsurer", "__NEW__/CoInsurer/6", undefined, [
			{ role: "contract", docRef: "c6" },
			{ role: "businessPartner", docRef: "bp6" }
		]);
		const result = OEDataGraphUtils.patchLinks(freshGraph(), [first, second, noDoc], "businessPartner", coInsurerModel);

		expect(readSide(result, "bp8", "CoInsurer", "businessPartner", first.linkId)?.targetDocRef).toBe(first.linkId);
		expect(readSide(result, "bp9", "CoInsurer", "businessPartner", second.linkId)?.targetDocRef).toBe(second.linkId);
		expect(result.links?.documentsById[first.linkId]).toBe(first.linkDocument);
		expect(result.links?.documentsById[second.linkId]).toBe(second.linkDocument);
		expect(childEntry(result, "bp6", "CoInsurer", "businessPartner", noDoc.linkId)).toBeDefined();
		expect(result.links?.linksBySourceId["bp6"]?.["CoInsurer"]?.["businessPartner"]?.linkEntries).toBeUndefined();
		expect(result.links?.documentsById[noDoc.linkId]).toBeUndefined();
	});

	it("does not mutate the input graph, addedLinks, or relationshipModel", () => {
		const graph = freshGraph();
		const graphSnapshot = structuredClone(graph);
		const added = addedLink("CoInsurer", "__NEW__/CoInsurer/10", { some: "field" }, [
			{ role: "contract", docRef: "c10" },
			{ role: "businessPartner", docRef: "bp10" }
		]);
		const addedSnapshot = structuredClone(added);
		const modelSnapshot = structuredClone(coInsurerModel);

		OEDataGraphUtils.patchLinks(graph, [added], "businessPartner", coInsurerModel);

		expect(graph).toEqual(graphSnapshot);
		expect(added).toEqual(addedSnapshot);
		expect(coInsurerModel).toEqual(modelSnapshot);
	});
});
