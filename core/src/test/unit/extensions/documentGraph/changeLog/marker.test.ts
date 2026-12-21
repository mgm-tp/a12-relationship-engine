// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, test } from "vitest";

import { type Change, type ChangeLog } from "../../../../../internal/documentGraph/core/index.js";
import {
	clearMarker,
	findMarker,
	newChangeLog,
	trim
} from "../../../../../internal/documentGraph/core/changeLog/changeLogImpl.js";

/**
 * Tests for changelog marker operations. Uses an utility function makeLog to
 * generate test data.
 */
describe("com.mgmtp.a12.relationshipengine-core.extensions.documentGraph.changeLog", () => {
	describe("marker", () => {
		/** Test if a marker with a given ID is found correctly. */
		test("findMarker", () => {
			expect(findMarker(makeLog("x1", "m1", "x2", "m2", "x3"))?.id, "finds marker inside list").to.equal("m2");
			expect(findMarker(makeLog("x1", "m1", "x2", "m2"))?.id, "finds marker at end of list").to.equal("m2");
			expect(findMarker(makeLog("m1", "x1", "x2"))?.id, "finds marker at beginning of list").to.equal("m1");
			expect(findMarker(makeLog("m1"))?.id, "finds marker as only element").to.equal("m1");
			expect(findMarker(makeLog())?.id, "returns undefined for empty list").to.equal(undefined);
			expect(findMarker(makeLog("x1", "x2", "x3"))?.id, "returns undefined absent marker").to.equal(undefined);
		});

		/** Test if the last marker is removed correctly. */
		test("clearMarker", () => {
			expect(clearMarker(makeLog("x1", "m1", "x2", "m2", "x3")).changes, "clear marker inside list").to.deep.equal(
				makeLog("x1", "m1", "x2", "x3").changes
			);

			expect(clearMarker(makeLog("x1", "m1", "x2", "m2")).changes, "clear marker at end of list").to.deep.equal(
				makeLog("x1", "m1", "x2").changes
			);

			expect(clearMarker(makeLog("m1", "x1", "x2")).changes, "clear marker at beginning of list").to.deep.equal(
				makeLog("x1", "x2").changes
			);

			expect(clearMarker(makeLog("m1")).changes, "finds marker as only element").to.deep.equal(makeLog().changes);

			const logWithoutMarker = makeLog("x1");
			expect(clearMarker(logWithoutMarker).changes, "unchanged if given an absent marker").to.equal(
				logWithoutMarker.changes
			);

			const emptyLog = makeLog();
			expect(clearMarker(emptyLog).changes, "unchanged if given an empty log").to.equal(emptyLog.changes);
		});

		/** Test if log is trimmed correctly. */
		test("trim", () => {
			expect(trim(makeLog("x1", "m1", "x2", "m2", "x3")).changes, "trim marker inside list").to.deep.equal(
				makeLog("x1", "m1", "x2").changes
			);

			expect(trim(makeLog("x1", "m1", "x2", "m2")).changes, "trim marker at end of list").to.deep.equal(
				makeLog("x1", "m1", "x2").changes
			);

			expect(trim(makeLog("m1", "x1", "x2")).changes, "trim marker beginning of list").to.deep.equal(makeLog().changes);

			expect(trim(makeLog("m1")).changes, "trim marker as only element").to.deep.equal(makeLog().changes);

			const logWithoutMarker = makeLog("x1");
			expect(trim(logWithoutMarker).changes, "unchanged if given an absent marker").to.equal(logWithoutMarker.changes);

			const emptyLog = makeLog();
			expect(trim(emptyLog).changes, "unchanged if given an empty log").to.equal(emptyLog.changes);

			expect(trim(makeLog("x1", "m1")).changeCounter, "trim should increase the changeCounter by one").to.equal(1);
		});
	});
});

/**
 * Utility function to generate a test changelog with pre-filled changes.
 *
 * The changes are generated from a given list of strings.
 *
 * If a string s starts with "m", a marker is generated with s as id.
 *
 * Otherwise, a docChanged is generated as a generic placeholder for "any other
 * change". The docChanged is not used in the tests.
 *
 * Note: The change counter is not set because it is not used in the tests.
 */
function makeLog(...entries: string[]): ChangeLog<string> {
	const cl = newChangeLog<string>();
	for (const entry of entries) {
		const change: Change<string> =
			entry[0] === "m" ? { kind: "marker", id: entry, snapshot: entry } : { kind: "docChanged", docRef: entry };
		cl.changes.push(change);
	}
	return cl;
}
