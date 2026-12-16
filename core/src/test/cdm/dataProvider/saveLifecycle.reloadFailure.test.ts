// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll } from "vitest";

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";

import { contractScene } from "./contractScene.js";
import type { Session } from "./saveLifecycleHarness.js";
import { scenarios, openScenario, pendingChanges, type Scenario } from "./saveLifecycleScenarios.js";
import { installScene } from "./saveLifecycleScene.js";

const linkAdds = scenarios.filter((scenario) => scenario.name.endsWith("link add"));

describe("a save whose reload of the persisted root fails", () => {
	beforeAll(() => installScene(contractScene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	describe.each(linkAdds)("$name", (scenario: Scenario) => {
		test("is done, since the server has the changes, and shows the reload as a loading error", async () => {
			const session = await openWithFailingReload(scenario);
			const mark = session.actions.length;
			await session.save();

			expect(session.actions.slice(mark)).toContain(ActivityActions.save.done.type);
			expect(session.dataHolder.loadingState).toBe("error");
			expect(session.dataHolder.savingState).not.toBe("error");
			expect(session.dataHolder.error).toBeDefined();
		});

		test("keeps the activity on the persisted root", async () => {
			const session = await openWithFailingReload(scenario);
			await session.save();

			expect(session.rootDocRef).not.toContain("NEW");
		});

		test("leaves nothing that a later save would send again", async () => {
			const session = await openWithFailingReload(scenario);
			await session.save();

			expect(pendingChanges(session)).toEqual([]);
			expect(await session.save()).toEqual([]);
		});
	});
});

async function openWithFailingReload(scenario: Scenario): Promise<Session> {
	const session = await openScenario(scenario);
	session.server.failNextQuery();

	return session;
}
