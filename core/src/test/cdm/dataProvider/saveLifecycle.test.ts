// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll } from "vitest";

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";

import { CddActions } from "../../../internal/cdm/cdd/redux/index.js";

import { contractScene, changeContractType } from "./contractScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { scenarios, openScenario, pendingChanges, placeholdersIn, type Scenario } from "./saveLifecycleScenarios.js";
import { installScene } from "./saveLifecycleScene.js";

describe("legacy scdm save lifecycle", () => {
	beforeAll(() => installScene(contractScene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	describe.each(scenarios)("$name", (scenario: Scenario) => {
		test("the first save persists the change", async () => {
			const session = await openScenario(scenario);
			const writes = await session.save();

			expect(writes).not.toEqual([]);
			expect(session.rootDocRef).not.toContain("NEW");
		});

		test("a second save without an edit sends nothing", async () => {
			const session = await openScenario(scenario);
			await session.save();

			expect(await session.save()).toEqual([]);
		});

		test("the saved state keeps no change entries", async () => {
			const session = await openScenario(scenario);
			await session.save();

			expect(pendingChanges(session)).toEqual([]);
		});

		test("the saved state keeps no drafting ids", async () => {
			const session = await openScenario(scenario);
			await session.save();

			expect(placeholdersIn(session)).toEqual([]);
		});

		test("the saved state renders the same cdd as a fresh open", async () => {
			const session = await openScenario(scenario);
			await session.save();
			const fresh = await Session.open(session.server, contractScene, session.rootDocRef);

			expect(session.cdd).toEqual(fresh.cdd);
		});

		test("an edit after the save sends only that edit", async () => {
			const session = await openScenario(scenario);
			await session.save();
			changeContractType(session, "after save");

			expect(await session.save()).toEqual([`MODIFY_DOCUMENT ${session.rootDocRef}`]);
		});

		test("the save reports done only after the persisted root is merged back", async () => {
			const session = await openScenario(scenario);
			const mark = session.actions.length;
			await session.save();
			const during = session.actions.slice(mark);

			expect(during).toContain(CddActions.merge.type);
			expect(during.lastIndexOf(CddActions.merge.type)).toBeLessThan(during.indexOf(ActivityActions.save.done.type));
		});

		test("a commit persists the change without reloading the closed activity", async () => {
			const session = await openScenario(scenario);
			const queriesBefore = session.server.queries.length;

			expect(await session.commit()).not.toEqual([]);
			expect(session.server.queries.slice(queriesBefore)).toEqual([]);
		});
	});
});
