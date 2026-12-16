// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe, beforeEach } from "vitest";

import { resetDocRefCounterForTesting } from "../../../../internal/cdm/cdd/redux/newDocRef.js";
import {
	computeSubActivityData,
	type NewLinkDescriptorSpecs
} from "../../../../internal/cdm/dataProvider/subactivity/computeSubActivityData.js";
import { newChangeLog } from "../../../../internal/documentGraph/core/changeLog/changeLogImpl.js";
import {
	createDG,
	type DgSlice,
	type DgChangeLogSlice,
	resetAddedLinkIndexForTesting
} from "../../../../internal/documentGraph/core/index.js";
import { replaceLinkRanksInDg } from "../../cdd/cddUtils/testUtils.js";

describe("com.mgmtp.a12.client.extensions.cdm.subactivity", () => {
	describe("computeSubActivityData", () => {
		beforeEach(() => {
			resetDocRefCounterForTesting();
			resetAddedLinkIndexForTesting();
		});
		const parentData: DgSlice & DgChangeLogSlice = {
			documentGraph: createDG(),
			changeLog: newChangeLog()
		};
		describe("given only the parent data", () => {
			test("returns the parent data", () => {
				expect(computeSubActivityData(parentData)).toEqual(parentData);
			});
		});

		describe("given parent data and addition data", () => {
			test("returns parent data extended by a new doc and link", () => {
				const addition: NewLinkDescriptorSpecs = {
					relationshipModel: "rm",
					sourceDocRef: "source/1",
					sourceRole: "source",
					targetDocRef: "target/1",
					targetModel: "targetModel",
					targetRole: "target"
				};

				const expected: DgSlice & DgChangeLogSlice = {
					changeLog: {
						changeCounter: 2,
						changes: [
							{
								docRef: "target/1",
								kind: "docAdded"
							},
							{
								kind: "linkAdded",
								linkId: "rm_NEW_1"
							}
						]
					},
					documentGraph: {
						documents: {
							byDocRef: {
								"source/1": {
									docRef: "source/1",
									loadingState: "missing"
								},
								"target/1": {
									docRef: "target/1",
									document: {},
									documentModelName: "targetModel",
									loadingState: "loaded"
								}
							}
						},
						links: {
							byId: {
								rm_NEW_1: {
									linkDocRef: undefined,
									linkRef: {
										id: "rm_NEW_1",
										linkDescriptor: {
											entities: [
												{
													docRef: "source/1",
													role: "source"
												},
												{
													docRef: "target/1",
													role: "target"
												}
											],
											relationshipModel: "rm"
										}
									},
									rank: 0
								}
							},
							linkIdsByDocId: {
								"source/1": ["rm_NEW_1"],
								"target/1": ["rm_NEW_1"]
							}
						}
					}
				};

				const actual = computeSubActivityData(parentData, addition);

				expect(replaceLinkRanksInDg(actual.documentGraph)).toEqual(expected.documentGraph);
				expect(actual.changeLog).toEqual(expected.changeLog);
			});
		});
	});
});
