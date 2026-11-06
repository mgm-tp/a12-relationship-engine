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

import { test, expect, describe } from "vitest";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipUiModel } from "../../../../models/index.js";
import type { RelationshipEngineDataHolder } from "../../dataHolder.js";
import type { DocumentGraph } from "../../state.js";
import type { FormModelIndex } from "../../utils/formModelLookup.js";
import { serializeInstanceId } from "../../utils/instanceId.js";

import { resolveSourceDocRefForHolder } from "./resolvedDocRef.js";

const RELATIONSHIP = "PostAddress";
const SOURCE_ROLE = "sourceRole";
const ROOT_DOC_REF = "cddDocument/0";

const UI_CONFIGURATION: RelationshipUiModel.Content = {
	relationshipName: RELATIONSHIP,
	targetRole: "targetRole",
	component: { componentType: "DualPaneSelection" }
};
const LOADED_STATE = { dirty: false, loadingState: "loaded", savingState: "not_saved" } as const;

function holder(uiModelId: string): RelationshipEngineDataHolder.AvailableItemsDataHolder {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: serializeInstanceId(uiModelId, "component"),
			uiConfiguration: UI_CONFIGURATION,
			sourceEntity: { docRef: null, role: SOURCE_ROLE },
			formModelPath: null
		},
		...LOADED_STATE
	};
}

function fmIndexWithDetachedRepeat(uiModelId: string, groupRef: string): FormModelIndex {
	const elementId = "detached-1";
	const detachedRepeat = { id: elementId, type: "DetachedRepeat", groupRef } as FormModel.DetachedRepeat;

	return {
		byId: { [elementId]: detachedRepeat },
		ancestorDetachedRepeatById: {},
		elementIdByUiModelId: { [uiModelId]: elementId },
		pathById: {}
	};
}

function relationshipGroup(
	id: string,
	relationship: string,
	targetRole: string,
	elements: DocumentModel.Element[] = []
): DocumentModel.Group {
	return {
		id,
		name: id,
		type: "Group",
		repeatability: 1,
		elements,
		annotations: [
			{ name: "cdm.relationship", value: relationship },
			{ name: "cdm.sourceRole", value: SOURCE_ROLE },
			{ name: "cdm.targetRole", value: targetRole },
			{ name: "cdm.targetDocumentModel", value: `${id}Model` }
		]
	};
}

function plainGroup(id: string, elements: DocumentModel.Element[] = []): DocumentModel.Group {
	return { id, name: id, type: "Group", repeatability: 1, elements };
}

function fakeDocumentModel(modelRoot: DocumentModel.Group): DocumentModel {
	return {
		header: { id: "TestDocumentModel", modelType: "document", modelVersion: "1" },
		content: { modelInfo: {}, modelConfig: { timeZone: "UTC" }, documentUniquenessCriteria: [], modelRoot }
	};
}

type LinkParams = { id: string; from: string; to: string; relationship: string; role: string };

function linkedDocumentGraph(links: LinkParams[]): DocumentGraph {
	const byId: DocumentGraph.LinksById = {};
	const linkIdsByDocId: { [docId: string]: string[] | undefined } = {};

	for (const { id, from, to, relationship, role } of links) {
		byId[id] = {
			linkRef: {
				id,
				linkDescriptor: {
					relationshipModel: relationship,
					entities: [
						{ role: SOURCE_ROLE, docRef: from },
						{ role, docRef: to }
					]
				}
			}
		};
		linkIdsByDocId[from] = [...(linkIdsByDocId[from] ?? []), id];
	}

	return { documents: { byDocRef: {} }, links: { byId, linkIdsByDocId }, changelogIndex: 0 };
}

// Strategy 2 disambiguation scenario, split out of `resolvedDocRef.strategies.test.ts` for the <200-line convention.
describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.resolvedDocRef.strategies.disambiguation", () => {
	describe("resolveSourceDocRefForHolder", () => {
		test("Strategy 2 disambiguation: same relationship under 2 parents, ancestorGroupRef selects correct path", () => {
			const modelRoot = plainGroup("Root", [
				relationshipGroup("PolicyHolder", "PolicyHolderRelationship", "policyHolderRole", [
					relationshipGroup(RELATIONSHIP, RELATIONSHIP, "targetRole")
				]),
				relationshipGroup("CoInsurer", "CoInsurerRelationship", "coInsurerRole", [
					relationshipGroup(RELATIONSHIP, RELATIONSHIP, "targetRole")
				])
			]);
			const documentModel = fakeDocumentModel(modelRoot);
			const link: LinkParams = {
				id: "link1",
				from: ROOT_DOC_REF,
				to: "coInsurerDoc",
				relationship: "CoInsurerRelationship",
				role: "coInsurerRole"
			};
			const documentGraph = linkedDocumentGraph([link]);
			// "CoInsurer" matches no loaded document (Strategy 1 falls through); the DetachedRepeat's groupRef is
			// then forwarded as the CDM ancestorGroupRef, disambiguating Strategy 2's 2 candidate chains.
			const fmIndex = fmIndexWithDetachedRepeat("uiModelC", "CoInsurer");

			const result = resolveSourceDocRefForHolder(
				holder("uiModelC"),
				documentGraph,
				fmIndex,
				documentModel,
				undefined,
				ROOT_DOC_REF
			);

			expect(result).toBe("coInsurerDoc");
		});
	});
});
