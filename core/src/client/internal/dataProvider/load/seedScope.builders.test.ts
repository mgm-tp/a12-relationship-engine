// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { seedScopeFromCdm, seedScopeFromUiModels } from "./seedScope.js";

function relationshipGroup(
	name: string,
	relationship: string,
	sourceRole: string,
	targetRole: string,
	elements: unknown[] = []
): unknown {
	return {
		type: "Group",
		id: `group_${name}`,
		name,
		annotations: [
			{ name: "cdm.relationship", value: relationship },
			{ name: "cdm.sourceRole", value: sourceRole },
			{ name: "cdm.targetRole", value: targetRole },
			{ name: "cdm.targetDocumentModel", value: `${targetRole}_Dm` }
		],
		elements
	};
}

function plainGroup(name: string, elements: unknown[] = []): unknown {
	return { type: "Group", id: `group_${name}`, name, elements };
}

function rootGroup(elements: unknown[]): DocumentModel.Group {
	return { type: "Group", id: "root", name: "root", repeatability: 1, elements } as unknown as DocumentModel.Group;
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.seedScope", () => {
	describe("seedScopeFromCdm", () => {
		it("reads one hop per relationship group from the CDM annotations", () => {
			const scope = seedScopeFromCdm(
				rootGroup([
					plainGroup("businessPartner"),
					relationshipGroup("CoInsurer", "CoInsurer", "businessPartner", "contract")
				])
			);

			expect(scope).toEqual([
				{ relationship: "CoInsurer", sourceRole: "businessPartner", targetRole: "contract", children: [] }
			]);
		});

		it("nests a relationship declared below another one", () => {
			const scope = seedScopeFromCdm(
				rootGroup([
					relationshipGroup("CoInsurer", "CoInsurer", "contract", "businessPartner", [
						plainGroup("businessPartner"),
						relationshipGroup("Location", "Location", "businessPartner", "address")
					])
				])
			);

			expect(scope).toEqual([
				{
					relationship: "CoInsurer",
					sourceRole: "contract",
					targetRole: "businessPartner",
					children: [{ relationship: "Location", sourceRole: "businessPartner", targetRole: "address", children: [] }]
				}
			]);
		});

		// A group without the relationship annotations is not a level of its own, only a container.
		it("treats a plain group as transparent rather than as a level", () => {
			const scope = seedScopeFromCdm(
				rootGroup([
					plainGroup("wrapper", [relationshipGroup("PostAddress", "PostAddress", "businessPartner", "address")])
				])
			);

			expect(scope).toEqual([
				{ relationship: "PostAddress", sourceRole: "businessPartner", targetRole: "address", children: [] }
			]);
		});
	});

	describe("seedScopeFromUiModels", () => {
		const teamPerson = {
			content: {
				entityCharacteristics: [
					{ role: "Team", documentModel: "Team_Dc" },
					{ role: "Person", documentModel: "Person_Dc" }
				]
			}
		} as RelationshipModel;

		it("derives the source role as the relationship model's other role", () => {
			const scope = seedScopeFromUiModels([{ relationshipName: "TeamPerson", targetRole: "Person" }], () => teamPerson);

			expect(scope).toEqual([{ relationship: "TeamPerson", sourceRole: "Team", targetRole: "Person", children: [] }]);
		});

		it("skips a UI model whose relationship model cannot be resolved", () => {
			const scope = seedScopeFromUiModels([{ relationshipName: "Unknown", targetRole: "Person" }], () => undefined);

			expect(scope).toEqual([]);
		});
	});
});
