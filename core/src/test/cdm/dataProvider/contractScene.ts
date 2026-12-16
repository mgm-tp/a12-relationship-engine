// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { assert } from "vitest";

import type { Model } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel, GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { CddActions } from "../../../internal/cdm/cdd/redux/index.js";
import type { LINK_ID } from "../../../internal/cdm/cdmCommons/cddTechnical.js";
import { DocumentProcessors } from "../../../internal/relationship/platform/document-processor.js";
import { createTestModels } from "../../mocks/ModelsUtil.js";

import type { FakeDataServices } from "./fakeDataServices.js";
import type { Session } from "./saveLifecycleHarness.js";
import { type Scene, ACTIVITY_ID } from "./saveLifecycleScene.js";

export interface ContractCdd {
	contract?: { type?: string };
	PolicyHolder?: { [LINK_ID]?: string; businessPartner?: { name?: string } };
	CoInsurer?: {
		[LINK_ID]?: string;
		t_docRef?: string;
		businessPartner?: { name?: string };
		relationship?: { additionalFields?: { since?: unknown } };
		Location?: { address?: { city?: string } }[];
	}[];
}

const CO_INSURER = "CoInsurer";
const BUSINESS_PARTNER = "BusinessPartner-document";
const ADDRESS = "Address-document";
const relationshipModelNames = ["PolicyHolder", CO_INSURER, "Location", "PostAddress"];
const documentModelNames = ["ContractCDM", "Contract-document", BUSINESS_PARTNER, ADDRESS];
const linkDocumentModelName = "CoInsurerAdditionalFields";

const modelsInScene = createTestModels(
	[...documentModelNames, linkDocumentModelName, ...relationshipModelNames].map(toDescriptor)
);
const [contractCdm] = modelsInScene as [DocumentModel];
const linkDocumentModel = modelsInScene.find((model) => model.header.id === linkDocumentModelName) as DocumentModel;
const [contractForm] = createTestModels([{ name: "ContractCDM-form", modelType: "form" }]) as [FormModel];
const contractModels = { documentModel: contractCdm, formModel: contractForm };

export const contractScene: Scene = {
	rootModel: "Contract-document",
	modelsInScene,
	modelsOf: () => contractModels
};

export function seedContract(server: FakeDataServices): {
	contract: string;
	policyHolderLink: string;
	unlinkedPartner: string;
} {
	const contract = server.addDocument("Contract-document", { contract: { type: "german" } });
	const policyHolderLink = linkPolicyHolder(server, contract, addBusinessPartner(server, "mgm"));

	for (const name of ["amazon", "google"]) {
		const partner = addBusinessPartner(server, name);
		const since = { additionalFields: { since: "2020-01-01" } };
		server.addLink(
			CO_INSURER,
			{ role: "contract", docRef: contract },
			{ role: "businessPartner", docRef: partner },
			since
		);
	}

	const unlinkedPartner = addBusinessPartner(server, "apple");
	const location = server.addDocument(ADDRESS, { address: { city: "Cupertino" } });
	server.addLink(
		"Location",
		{ role: "businessPartner", docRef: unlinkedPartner },
		{ role: "address", docRef: location }
	);

	return { contract, policyHolderLink, unlinkedPartner };
}

export function addBusinessPartner(server: FakeDataServices, name: string): string {
	return server.addDocument(BUSINESS_PARTNER, { businessPartner: { id: name, name } });
}

export function linkPolicyHolder(server: FakeDataServices, contract: string, partner: string): string {
	return server.addLink(
		"PolicyHolder",
		{ role: "contract", docRef: contract },
		{ role: "businessPartner", docRef: partner }
	);
}

export function changeContractType(session: Session, type: string): void {
	session.change(
		cddWith(session, (cdd) => (cdd.contract = { ...cdd.contract, type })),
		[
			{ elementName: "contract", index: 1 },
			{ elementName: "type", index: 1 }
		]
	);
}

export async function linkCoInsurer(session: Session, partnerDocRef: string): Promise<void> {
	addCoInsurerLink(session, partnerDocRef);
	await session.load();
}

export function addCoInsurerLink(session: Session, partnerDocRef: string): void {
	const candidate = session.server.documents.get(partnerDocRef);
	assert.isDefined(candidate);
	session.dispatch(
		CddActions.addCddLink({
			activityId: ACTIVITY_ID,
			targetRole: "businessPartner",
			linkDescriptor: coInsurerDescriptor(session.rootDocRef, partnerDocRef),
			candidateDoc: candidate.document as GroupInstance,
			setDirty: true
		})
	);
}

export function changeCoInsuredSince(session: Session, row: number, isoDate: string): void {
	const parsed = DocumentProcessors.postLoad({ additionalFields: { since: isoDate } }, linkDocumentModel);
	const since = (parsed as { additionalFields: { since: unknown } }).additionalFields.since;
	const document = cddWith(session, (cdd) => {
		const link = cdd.CoInsurer?.[row - 1];
		assert.isDefined(link);
		link.relationship = { additionalFields: { since } };
	});
	session.change(document, [
		{ elementName: CO_INSURER, index: row },
		{ elementName: "relationship", index: 1 },
		{ elementName: "additionalFields", index: 1 },
		{ elementName: "since", index: 1 }
	]);
}

function contractCddOf(session: Session): ContractCdd {
	return session.cdd as ContractCdd;
}

function cddWith(session: Session, mutate: (cdd: ContractCdd) => void): ContractCdd {
	const cdd = structuredClone(contractCddOf(session));
	mutate(cdd);

	return cdd;
}

function coInsurerDescriptor(contractDocRef: string, partnerDocRef: string) {
	return {
		relationshipModel: CO_INSURER,
		entities: [
			{ role: "contract", docRef: contractDocRef },
			{ role: "businessPartner", docRef: partnerDocRef }
		]
	};
}

function toDescriptor(name: string): Model.Descriptor {
	return { name, modelType: relationshipModelNames.includes(name) ? "relationship" : "document" };
}
