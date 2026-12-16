// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import { collectSeedSelection } from "./seedScope.js";
import { graphOf, hop } from "./seedScope.test-helpers.js";

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.collectSeedSelection traversal", () => {
	// graph only matters as deep as the model declares hops.
	it("terminates on a cyclic graph, collecting as deep as the scope declares", () => {
		const documentGraph = graphOf([
			{
				id: "l-up",
				relationship: "TeamTeam",
				entities: [
					{ role: "Child", docRef: "Team/1" },
					{ role: "Parent", docRef: "Team/2" }
				]
			},
			{
				id: "l-down",
				relationship: "TeamTeam",
				entities: [
					{ role: "Parent", docRef: "Team/2" },
					{ role: "Child", docRef: "Team/1" }
				]
			}
		]);

		const scope = [
			hop("TeamTeam", "Child", "Parent", [hop("TeamTeam", "Parent", "Child", [hop("TeamTeam", "Child", "Parent")])])
		];
		const selection = collectSeedSelection(documentGraph, "Team/1", scope);

		expect([...selection.docRefs].sort()).toEqual(["Team/1", "Team/2"]);
	});

	// silence the other.
	it("follows both hops that land on the same document, in either declared order", () => {
		const documentGraph = graphOf([
			{
				id: "l-location",
				relationship: "Location",
				entities: [
					{ role: "businessPartner", docRef: "Person/7" },
					{ role: "address", docRef: "Address/3" }
				]
			},
			{
				id: "l-postal",
				relationship: "PostAddress",
				entities: [
					{ role: "businessPartner", docRef: "Person/7" },
					{ role: "address", docRef: "Address/3" }
				]
			},
			{
				id: "l-owner",
				relationship: "AddressOwner",
				entities: [
					{ role: "address", docRef: "Address/3" },
					{ role: "owner", docRef: "Owner/9" }
				]
			}
		]);

		const nested = hop("Location", "businessPartner", "address", [hop("AddressOwner", "address", "owner")]);
		const bare = hop("PostAddress", "businessPartner", "address");

		const nestedFirst = collectSeedSelection(documentGraph, "Person/7", [nested, bare]);
		const bareFirst = collectSeedSelection(documentGraph, "Person/7", [bare, nested]);

		expect([...nestedFirst.docRefs].sort()).toEqual(["Address/3", "Owner/9", "Person/7"]);
		expect([...bareFirst.docRefs].sort()).toEqual(["Address/3", "Owner/9", "Person/7"]);
	});
});
