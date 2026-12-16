// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll } from "vitest";

import {
	type ContractCdd,
	contractScene,
	seedContract,
	addBusinessPartner,
	linkPolicyHolder,
	changeContractType
} from "./contractScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { newServer, installScene } from "./saveLifecycleScene.js";

describe("an activity opened on a selected link of a single-valued relationship", () => {
	beforeAll(() => installScene(contractScene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	test("shows the selected policy holder before and after a save", async () => {
		const session = await openOnFirstOfTwoPolicyHolders();

		expect(policyHolderOf(session)).toBe("mgm");

		changeContractType(session, "edited");
		await session.save();

		expect(policyHolderOf(session)).toBe("mgm");
	});

	test("keeps the selected link in its cdd state after a save", async () => {
		const session = await openOnFirstOfTwoPolicyHolders();
		const selectedLinkId = session.data.cddState.selectedLinkId;
		changeContractType(session, "edited");
		await session.save();

		expect(selectedLinkId).toBeDefined();
		expect(session.data.cddState.selectedLinkId).toBe(selectedLinkId);
	});
});

async function openOnFirstOfTwoPolicyHolders(): Promise<Session> {
	const server = newServer(contractScene);
	const { contract, policyHolderLink } = seedContract(server);
	linkPolicyHolder(server, contract, addBusinessPartner(server, "siemens"));

	return Session.open(server, contractScene, contract, policyHolderLink);
}

function policyHolderOf(session: Session): string | undefined {
	return (session.cdd as ContractCdd).PolicyHolder?.businessPartner?.name;
}
