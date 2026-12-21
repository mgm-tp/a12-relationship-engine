// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { NEW_INSTANCE_IDENTIFIER, type Model } from "@com.mgmtp.a12.client/client-core";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { toCdd } from "../../../../internal/cdm/cdd/core/adapter/toCdd.js";
import { type CdmData, createEmptyCdmData } from "../../../../internal/cdm/cddUtils/cdmData.js";
import {
	type DeepReadonly,
	type DgLinkInternal,
	type DocumentGraph
} from "../../../../internal/documentGraph/core/index.js";
import * as DgOps from "../../../../internal/documentGraph/core/impl/dg.js";
import { createTestModels } from "../../../mocks/ModelsUtil.js";
import { MOCK_MODEL_GRAPH } from "../../../mocks/relationships/ModelGraph.js";

export function replaceLinkRanksInDg(dg: DeepReadonly<DocumentGraph>): DeepReadonly<DocumentGraph> {
	const getNextRank = createGetNextRank();

	const linksByIdWithReplacedRank = Object.fromEntries(
		Object.entries((dg as DocumentGraph).links.byId).map((entry) => {
			const [key, link] = entry;
			const updatedLink: DgLinkInternal = { ...link, rank: getNextRank() };

			return [key, updatedLink] as const;
		})
	);

	return {
		...dg,
		links: {
			...dg.links,
			byId: linksByIdWithReplacedRank
		}
	};

	function createGetNextRank(): () => number {
		let rank = 0;
		return () => rank++;
	}
}

export function setupCddUtilsTestData(params?: { partialDg?: DocumentGraph }) {
	const testModelDescriptors: Model.Descriptor[] = [
		{
			name: "NaturalPersonCDM",
			modelType: "document"
		}
	];
	const testModels = createTestModels(testModelDescriptors);
	const cdm = testModels[0] as DocumentModel;
	const initialCdmData: CdmData = createEmptyCdmData(cdm, "NaturalPerson-document", NEW_INSTANCE_IDENTIFIER);

	const sceneDmDescriptors: Model.Descriptor[] = [
		{
			name: "NaturalPersonCDM",
			modelType: "document"
		},
		{
			name: "NaturalPerson-document",
			modelType: "document"
		},
		{
			name: "Address-document",
			modelType: "document"
		},
		{
			name: "Contract-document",
			modelType: "document"
		},
		{
			name: "CoInsurerAdditionalFields",
			modelType: "document"
		}
	];
	const documentModelsInScene = createTestModels(sceneDmDescriptors) as DocumentModel[];
	const cdmData = params?.partialDg ? extendCdmData(initialCdmData, params.partialDg) : initialCdmData;

	return {
		cdmData,
		documentModelsInScene,
		modelGraph: MOCK_MODEL_GRAPH
	};
}

function extendCdmData(data: CdmData, partialDg: DocumentGraph): CdmData {
	const [updatedDg] = DgOps.mergeInto({ dg: data.documentGraph, partialDg });
	const cdm = data.cddState.cdm;
	const updatedCdd = toCdd(updatedDg, NEW_INSTANCE_IDENTIFIER, cdm.content.modelRoot);
	return {
		documentGraph: updatedDg,
		changeLog: data.changeLog, // not extending the changeLog
		cddState: {
			...data.cddState,
			cachedCdd: {
				...data.cddState.cachedCdd,
				cdd: updatedCdd
			}
		}
	};
}
