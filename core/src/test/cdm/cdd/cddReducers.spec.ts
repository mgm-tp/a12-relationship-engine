// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { type Relationship as RelationshipServerApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { toCdd } from "../../../internal/cdm/cdd/core/adapter/toCdd.js";
import { newCddState, reduceCddState } from "../../../internal/cdm/cdd/core/impl/cddStateImpl.js";
import { CddActions } from "../../../internal/cdm/cdd/redux/index.js";
import {
	handleCddAddLinks,
	handleCddRemoveLinks,
	handleCddReplaceLink,
	type ScdmDataHolderShape
} from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { deserializeDocumentModel } from "../../../internal/cdm/commons/modelUtils.js";
import { type DeepReadonly, type DocumentGraph } from "../../../internal/documentGraph/core/index.js";
import { newChangeLog } from "../../../internal/documentGraph/core/changeLog/changeLogImpl.js";
import { createLinkDescriptor } from "../../mocks/relationships/mocks.js";
import dg from "../../mocks/scdm/loadDG/dg.json" with { type: "json" };
import { createDataHolder } from "../../utils/activity.js";

import contractCDM from "../testData/ContractCDM.json" with { type: "json" };

import cddDocument from "./Contract24CddWithSinceNull.json" with { type: "json" };
import policeHolderLinkRef from "./PoliceHolderLinkRef.json" with { type: "json" };

describe("com.mgmtp.a12.relationshipengine-core.extensions.cdm.cdd", () => {
	describe("reduceCddState", () => {
		const cdm = deserializeDocumentModel(contractCDM);
		const partialCddState = {
			rootDocRef: "Contract-document/24",
			cdm,
			pendingUsages: []
		};
		test("returns new cdd state with added cachedCdd and change counter if previous cdd state is undefined", () => {
			const newCddState = reduceCddState(dg as DocumentGraph, 3, undefined, partialCddState);

			const expectedCdd = toCdd(
				dg as DocumentGraph,
				partialCddState.rootDocRef,
				partialCddState.cdm.content?.modelRoot
			);

			expect(newCddState).to.be.deep.equal({
				...partialCddState,
				cachedCdd: {
					cdd: expectedCdd,
					snapshotChangeCounter: 3
				}
			});
		});

		test("returns new cdd state with updated cachedCdd and change counter if updated cdd state is undefined", () => {
			const previousCddState = {
				...partialCddState,
				cachedCdd: {
					cdd: {},
					snapshotChangeCounter: 1
				}
			};

			const newCddState = reduceCddState(dg as DocumentGraph, 3, previousCddState, undefined);

			const expectedCdd = toCdd(
				dg as DocumentGraph,
				previousCddState.rootDocRef,
				previousCddState.cdm.content?.modelRoot
			);

			expect(newCddState).to.be.deep.equal({
				...previousCddState,
				cachedCdd: {
					cdd: expectedCdd,
					snapshotChangeCounter: 3
				}
			});
		});

		test("returns previous cdd state if its change counter is equal to the new change counter", () => {
			const newChangeCounter = 7;
			const previousCddState = {
				...partialCddState,
				cachedCdd: {
					cdd: {},
					snapshotChangeCounter: newChangeCounter
				}
			};

			const newCddState = reduceCddState(dg as DocumentGraph, newChangeCounter, previousCddState, undefined);

			expect(newCddState).to.be.deep.equal(previousCddState);
		});
	});

	describe("handleCddReplaceLink", () => {
		const activityId = "123";
		const cdm = deserializeDocumentModel(contractCDM);
		const documentGraph = dg as DeepReadonly<DocumentGraph>;
		const cdd = toCdd(documentGraph, "Contract-document/24", cdm.content.modelRoot);
		const cddState = {
			...newCddState("Contract-document/24", cdm),
			cdd,
			cachedCdd: {
				cdd: cddDocument,
				snapshotChangeCounter: 5
			}
		};
		const removeLinkRef = policeHolderLinkRef as RelationshipServerApi.LinkRef;
		const addPayload = {
			activityId,
			targetRole: "businessPartner",
			linkDescriptor: createLinkDescriptor(
				"PolicyHolder",
				"Contract-document/24",
				"contract",
				"BusinessPartner-document/23",
				"businessPartner"
			),
			setDirty: true as const
		};

		function createScdmDataHolder(): ScdmDataHolderShape {
			return createDataHolder({
				descriptor: {
					section: "Relationships",
					model: "ContractCDM",
					instance: "Contract-document/24"
				},
				dirty: false,
				data: { cddState, documentGraph, changeLog: newChangeLog() }
			}) as ScdmDataHolderShape;
		}

		// generated link ids ("<relsh>_NEW_<n>") and ranks come from global counters and differ per call
		function normalizeGeneratedValues(value: unknown): unknown {
			return JSON.parse(
				JSON.stringify(value)
					.replace(/PolicyHolder_NEW_\d+/g, "PolicyHolder_NEW_X")
					.replace(/"rank":\d+/g, '"rank":0')
			);
		}

		test("replaces atomically with the same result as remove followed by add", () => {
			const dataHolder = createScdmDataHolder();

			const replaced = handleCddReplaceLink(dataHolder, CddActions.replacedCddLink({ ...addPayload, removeLinkRef }));

			const composed = handleCddAddLinks(
				handleCddRemoveLinks(
					dataHolder,
					CddActions.removedCddLink({ activityId, linkRef: removeLinkRef, setDirty: true })
				),
				CddActions.addCddLink(addPayload)
			);

			expect(normalizeGeneratedValues(replaced)).to.be.deep.equal(normalizeGeneratedValues(composed));
			expect(replaced.dirty).to.be.true;
		});
	});
});
