// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll, assert } from "vitest";

import { type ContractCdd, contractScene, seedContract, addCoInsurerLink } from "./contractScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { installScene, newServer } from "./saveLifecycleScene.js";

describe("a co-insurer linked without loading its path", () => {
	beforeAll(() => installScene(contractScene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	test("is shown with its document and locations once the save has reloaded the root", async () => {
		const server = newServer(contractScene);
		const seed = seedContract(server);
		const session = await Session.open(server, contractScene, seed.contract);
		addCoInsurerLink(session, seed.unlinkedPartner);

		expect(citiesOf(coInsurerRow(session, seed.unlinkedPartner))).toEqual([]);

		await session.save();
		const row = coInsurerRow(session, seed.unlinkedPartner);

		expect(row.businessPartner?.name).toBe("apple");
		expect(citiesOf(row)).toEqual(["Cupertino"]);
	});
});

type CoInsurerRow = NonNullable<ContractCdd["CoInsurer"]>[number];

function coInsurerRow(session: Session, partnerDocRef: string): CoInsurerRow {
	const row = (session.cdd as ContractCdd).CoInsurer?.find((candidate) => candidate.t_docRef === partnerDocRef);
	assert.isDefined(row, `co-insurer ${partnerDocRef} is not in the cdd`);

	return row;
}

function citiesOf(row: CoInsurerRow): string[] {
	return row.Location?.map((location) => location.address?.city ?? "") ?? [];
}
