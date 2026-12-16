// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { applyChanges, newChangeLog } from "../../../../../internal/documentGraph/core/changeLog/changeLogImpl.js";
import type { Change, DocumentGraph } from "../../../../../internal/documentGraph/core/index.js";

describe("com.mgmtp.a12.relationshipengine-core.extensions.documentGraph.changeLog", () => {
	describe("applyChanges", () => {
		test("appends the given changes to the change log", () => {
			const changeLog = newChangeLog();

			const testChanges: Change<DocumentGraph>[] = [
				{
					docRef: "abc",
					kind: "docChanged"
				},
				{
					docRef: "def",
					kind: "docAdded"
				}
			];

			const updatedChangeLog = applyChanges(changeLog, testChanges);

			expect(updatedChangeLog.changeCounter, "change counter is 2 after applying changes once").toBe(2);

			expect(updatedChangeLog.changes, "changes are added in the same order as passed to applyChanges").toEqual(
				testChanges
			);
		});

		test("returns the same change log if no changes were passed", () => {
			const changeLog = newChangeLog();

			const testChanges: Change<DocumentGraph>[] = [];

			const updatedChangeLog = applyChanges(changeLog, testChanges);

			expect(updatedChangeLog.changeCounter, "change counter is 0 after applying no changes").toBe(0);

			expect(updatedChangeLog.changes, "no changes were added").toEqual([]);
		});

		test("collapses subsequent docAdded changes but still increases the change counter", () => {
			const logAfter1stChange = applyChanges(newChangeLog(), [
				{
					docRef: "abc",
					kind: "docChanged"
				}
			]);

			expect(logAfter1stChange.changeCounter).toBe(1);
			expect(logAfter1stChange.changes.length).toBe(1);

			const logAfter2ndChange = applyChanges(logAfter1stChange, [
				{
					docRef: "abc",
					kind: "docChanged"
				}
			]);

			expect(logAfter2ndChange.changeCounter, "the change counter is 2 after applying changes twice").toBe(2);

			expect(
				logAfter2ndChange.changes.length,
				"there is only 1 change in the log after collapsing identical changes"
			).toBe(1);

			expect(logAfter1stChange.changes[0], "the change in the log was not modified due to collapsing").toEqual(
				logAfter2ndChange.changes[0]
			);
		});
	});
});
