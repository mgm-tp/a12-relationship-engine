// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { deserializeDocumentModel } from "../../../../internal/cdm/commons/modelUtils.js";
import { flatten } from "../../../../internal/cdm/commons/utils.js";
import { cdmToGraph } from "../../../../internal/cdm/dataProvider/smg/cdmToGraph.js";
import cdm from "../../testData/ContractCDM.json" with { type: "json" };

describe("com.mgmtp.a12.relationshipengine-core.extensions.cdm.data-provider", () => {
	const dm = deserializeDocumentModel(cdm);

	describe(`cdmToGraph`, () => {
		const cdmGraph = cdmToGraph(dm, "");

		test("CDM_Graph should have root with name 'Contract-document'", () => {
			const rootModelName = cdmGraph.root.name;
			expect(rootModelName).to.equal("Contract-document");
		});

		test("Graph contains all relationships", () => {
			const relationshipMap = cdmGraph.relationships;
			const relationships = flatten(relationshipMap);
			expect(relationships).to.have.length(4);
		});
	});

	describe(`graphForSubCDM`, () => {
		const cdmGraph = cdmToGraph(dm, "/PolicyHolder");

		test("CDM_Graph should have root with name 'BusinessPartner'", () => {
			const rootModelName = cdmGraph.root.name;
			expect(rootModelName).to.equal("BusinessPartner-document");
		});

		test("Graph contains all relationships", () => {
			const relationshipMap = cdmGraph.relationships;
			const relationships = flatten(relationshipMap);
			expect(relationships).to.have.length(2);
		});
	});
});
