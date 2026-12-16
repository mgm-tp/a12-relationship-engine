// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import { collectSeedSelection } from "./seedScope.js";
import { graphOf, hop } from "./seedScope.test-helpers.js";

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.collectSeedSelection", () => {
	it("takes what the scope declares and leaves the rest of the parent graph alone", () => {
		const documentGraph = graphOf([
			{
				id: "l-coinsurer",
				relationship: "CoInsurer",
				linkDocRef: "CoInsurerFields/1",
				entities: [
					{ role: "businessPartner", docRef: "Person/7" },
					{ role: "contract", docRef: "Contract/1" }
				]
			},
			{
				id: "l-coverage",
				relationship: "ContractCoverage",
				entities: [
					{ role: "contract", docRef: "Contract/1" },
					{ role: "coverage", docRef: "Coverage/9" }
				]
			}
		]);

		const selection = collectSeedSelection(documentGraph, "Person/7", [
			hop("CoInsurer", "businessPartner", "contract")
		]);

		expect([...selection.docRefs].sort()).toEqual(["CoInsurerFields/1", "Contract/1", "Person/7"]);
		expect([...selection.linkIds]).toEqual(["l-coinsurer"]);
	});

	it("follows a nested hop from the document the previous hop landed on", () => {
		const documentGraph = graphOf([
			{
				id: "l-coinsurer",
				relationship: "CoInsurer",
				entities: [
					{ role: "contract", docRef: "Contract/1" },
					{ role: "businessPartner", docRef: "Person/7" }
				]
			},
			{
				id: "l-location",
				relationship: "Location",
				entities: [
					{ role: "businessPartner", docRef: "Person/7" },
					{ role: "address", docRef: "Address/3" }
				]
			}
		]);

		const scope = [hop("CoInsurer", "contract", "businessPartner", [hop("Location", "businessPartner", "address")])];
		const selection = collectSeedSelection(documentGraph, "Contract/1", scope);

		expect([...selection.docRefs].sort()).toEqual(["Address/3", "Contract/1", "Person/7"]);
	});

	// `TeamTeam_Re` carries both ends on `Team_Dc`: matching the docRef alone resolves back onto itself.
	it("keeps a self-referencing relationship pointing the declared way", () => {
		const documentGraph = graphOf([
			{
				id: "l-subteam",
				relationship: "TeamTeam",
				entities: [
					{ role: "Parent", docRef: "Team/1" },
					{ role: "Child", docRef: "Team/2" }
				]
			}
		]);

		const asParent = collectSeedSelection(documentGraph, "Team/1", [hop("TeamTeam", "Parent", "Child")]);
		const asChild = collectSeedSelection(documentGraph, "Team/2", [hop("TeamTeam", "Child", "Parent")]);
		const wrongWay = collectSeedSelection(documentGraph, "Team/2", [hop("TeamTeam", "Parent", "Child")]);

		expect([...asParent.docRefs].sort()).toEqual(["Team/1", "Team/2"]);
		expect([...asChild.docRefs].sort()).toEqual(["Team/1", "Team/2"]);
		expect([...wrongWay.docRefs]).toEqual(["Team/2"]);
	});

	it("isolates the opened link when duplicates of the same relationship exist", () => {
		const documentGraph = graphOf([
			{
				id: "l-lead",
				relationship: "TeamPerson",
				entities: [
					{ role: "Team", docRef: "Team/1" },
					{ role: "Person", docRef: "Person/7" }
				]
			},
			{
				id: "l-tester",
				relationship: "TeamPerson",
				entities: [
					{ role: "Team", docRef: "Team/1" },
					{ role: "Person", docRef: "Person/9" }
				]
			}
		]);

		const scope = [hop("TeamPerson", "Team", "Person")];
		const both = collectSeedSelection(documentGraph, "Team/1", scope);
		const isolated = collectSeedSelection(documentGraph, "Team/1", scope, "l-tester");

		expect([...both.linkIds].sort()).toEqual(["l-lead", "l-tester"]);
		expect([...isolated.linkIds]).toEqual(["l-tester"]);
		expect([...isolated.docRefs].sort()).toEqual(["Person/9", "Team/1"]);
	});

	// `cdm.targetDocumentModel` may name an abstract supertype; matching on it would drop every subtype.
	it("matches on relationship and role regardless of the document model behind the docRef", () => {
		const documentGraph = graphOf([
			{
				id: "l-employee",
				relationship: "TeamPerson",
				entities: [
					{ role: "Team", docRef: "Team/1" },
					{ role: "Person", docRef: "PersonEmployee/4" }
				]
			}
		]);

		const selection = collectSeedSelection(documentGraph, "Team/1", [hop("TeamPerson", "Team", "Person")]);

		expect([...selection.docRefs].sort()).toEqual(["PersonEmployee/4", "Team/1"]);
	});
});
