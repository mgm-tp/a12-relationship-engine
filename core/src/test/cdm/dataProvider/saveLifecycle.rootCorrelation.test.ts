// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, vi, afterAll, beforeAll } from "vitest";

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import { CATEGORY, CHILD_CATEGORIES, categoryScene } from "./categoryScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { pendingChanges, placeholdersIn } from "./saveLifecycleScenarios.js";
import { newServer, installScene } from "./saveLifecycleScene.js";

interface CategoryCdd {
	Properties?: { name?: string };
	[CHILD_CATEGORIES]?: { Properties?: { name?: string } }[];
}

const scene = categoryScene();

describe("new root with a child of the same document model, saved together", () => {
	beforeAll(() => installScene(scene));
	afterAll(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	test("the first save creates both documents and links them", async () => {
		const session = await openWithRootAndChild();

		expect(await session.save()).toEqual([
			`ADD_DOCUMENT ${CATEGORY}`,
			`ADD_DOCUMENT ${CATEGORY}`,
			`ADD_LINK CategoryCategory ${CATEGORY}/1->${CATEGORY}/2`
		]);
	});

	test("the activity continues on the root's docRef, not the child's", async () => {
		const session = await openWithRootAndChild();
		await session.save();
		const root = session.server.documents.get(session.rootDocRef);

		expect(root?.document).toEqual({ Properties: { name: "root" } });
	});

	test("the saved state renders the same cdd as a fresh open", async () => {
		const session = await openWithRootAndChild();
		await session.save();
		const fresh = await Session.open(session.server, scene, session.rootDocRef);

		expect(pendingChanges(session)).toEqual([]);
		expect(placeholdersIn(session)).toEqual([]);
		expect(session.cdd).toEqual(fresh.cdd);
	});
});

async function openWithRootAndChild(): Promise<Session> {
	const session = await Session.open(newServer(scene), scene, NEW_INSTANCE_IDENTIFIER);
	const withRootName: CategoryCdd = { ...session.cdd, Properties: { name: "root" } };
	session.change(withRootName, [
		{ elementName: "Properties", index: 1 },
		{ elementName: "name", index: 1 }
	]);
	const withChild: CategoryCdd = { ...session.cdd, [CHILD_CATEGORIES]: [{ Properties: { name: "child" } }] };
	session.change(withChild, [
		{ elementName: CHILD_CATEGORIES, index: 1 },
		{ elementName: "Properties", index: 1 },
		{ elementName: "name", index: 1 }
	]);

	return session;
}
