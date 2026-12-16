// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll } from "vitest";

import { ActivityActions, type Activity } from "@com.mgmtp.a12.client/client-core";

import { contractScene, seedContract, changeContractType } from "./contractScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { ACTIVITY_ID, newServer, installScene } from "./saveLifecycleScene.js";

const DUC_ERROR = { errorCode: "UNIQUE_CONSTRAINT_VIOLATION", messages: [] } as unknown as Activity.Error;

const VALIDATION_ERROR: Activity.Error = { errorCode: "VALIDATION_ERROR", validationMessages: {} };

describe("a legacy CDM activity's stale uniqueness-violation banner", () => {
	beforeAll(() => installScene(contractScene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	test("clears once the retried save succeeds", async () => {
		const session = await openExistingContract();
		reportStaleError(session, DUC_ERROR);
		changeContractType(session, "edited");
		await session.save();

		expect(session.dataHolder.error).toBeUndefined();
	});

	test("is not cleared when the activity carries an unrelated error", async () => {
		const session = await openExistingContract();
		reportStaleError(session, VALIDATION_ERROR);
		changeContractType(session, "edited");
		await session.save();

		expect(session.dataHolder.error).toEqual(VALIDATION_ERROR);
	});
});

async function openExistingContract(): Promise<Session> {
	const server = newServer(contractScene);
	const seed = seedContract(server);

	return Session.open(server, contractScene, seed.contract);
}

function reportStaleError(session: Session, error: Activity.Error): void {
	session.dispatch(ActivityActions.error({ activityId: ACTIVITY_ID, operationType: "saving", error }));
}
