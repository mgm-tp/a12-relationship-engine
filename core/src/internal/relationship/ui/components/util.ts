// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	type OverviewEngineApi,
	type OverviewEngineState,
	SortingOrder,
	OverviewModel
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { type LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

import { DocumentModelUtils } from "../../../shared/utils.js";
import { getEntityByRole } from "../../../cdm/commons/relationshipModelUtils.js";
import { type Relationship } from "../../relationship.js";

/** @internal */
export function getSortingProps(
	relationshipInstance?: Relationship.CandidateInstance,
	engineModels?: Relationship.OverviewModels
): OverviewEngineState["sorting"] | undefined {
	if (relationshipInstance === undefined || engineModels === undefined || engineModels.loadingState !== "loaded") {
		return undefined;
	}

	const {
		candidateQuery: { sorts }
	} = relationshipInstance;
	if (sorts === undefined) {
		return undefined;
	}

	const {
		documentModel,
		overviewModel: {
			content: { columns }
		}
	} = engineModels;

	return sorts.map(({ path, order }) => {
		const columnIndex = columns.findIndex(
			(col) =>
				OverviewModel.ReferenceColumn.isAssignableFrom(col) &&
				DocumentModelUtils.getElementPathForId(col.elementRef, documentModel) === path
		);
		if (columnIndex < 0) {
			throw new Error(`No column could be found for the path "${path}"`);
		}

		return { order: order === "DESC" ? SortingOrder.DESC : SortingOrder.ASC, path };
	});
}

/** @internal */
export function getFilterProps(
	relationshipInstance?: Relationship.CandidateInstance
): OverviewEngineApi.FilterMap | undefined {
	if (relationshipInstance === undefined) {
		return undefined;
	}

	const {
		candidateQuery: { filter }
	} = relationshipInstance;

	return filter && filter.filters;
}

/** @internal */
export function getCandidatePaginationProps(
	relationshipInstance?: Relationship.CandidateInstance
): OverviewEngineApi.Pagination | undefined {
	if (relationshipInstance === undefined) {
		return undefined;
	}

	const { fullCount, pageNumber, pageSize } = relationshipInstance.candidatePagination;

	return {
		pageCount: Math.ceil((fullCount <= 0 ? 1 : fullCount) / pageSize),
		pageNumber,
		pageSize
	};
}

/** @internal */
export function omitActionColumnWidth(overviewModel: OverviewModel): OverviewModel {
	return {
		...overviewModel,
		content: {
			...overviewModel.content,
			configuration: {
				...overviewModel.content.configuration,
				actionColumnWidth: undefined
			}
		}
	};
}

/**
 * @internal
 */
export function areMaxLinksAdded(
	numberOfLinks: number,
	relationshipModel: RelationshipModel,
	targetRole: string
): boolean {
	const targetEntityCharacteristic = getEntityByRole(relationshipModel, targetRole);
	const multiplicityUpperLimit = targetEntityCharacteristic?.linkConstraints.multiplicity.upperLimit;

	return typeof multiplicityUpperLimit === "number" && numberOfLinks >= multiplicityUpperLimit;
}

/** @internal */
export interface DocumentId {
	readonly documentId: string;
}

export interface LocalizedLabelConfig {
	// we cannot use an index signature since this structure can be described in a picus model
	readonly label?: LocalizedModelText;
}
