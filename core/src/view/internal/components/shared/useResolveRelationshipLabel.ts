// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import type { Labels, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type DocumentModel, DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import {
	type LocalizedModelText,
	type LocalizedText,
	type Localizer,
	localizableFromModel
} from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { pickLocalizedText } from "../../languages/index.js";

const documentServiceFactory = new DocumentServiceFactory();

/**
 * Resolves the label in the current language: the Relationship UI Model label, else the target role label.
 * Applications can override either through its localization key.
 */
export function resolveRelationshipLabel(
	uiModel: RelationshipUiModel,
	relationshipModel: RelationshipModel | undefined,
	localizer: Localizer
): string {
	const { relationshipName, targetRole } = uiModel.content;
	const uiModelLabels = withText(uiModel.header.labels);
	const roleLabels = withText(
		relationshipModel?.content.entityCharacteristics.find((ec) => ec.role === targetRole)?.labels
	);

	return (
		localizer(
			localizableFromModel(`relationship.relationshipUiModel.${uiModel.header.id}.labels`, uiModelLabels),
			localizableFromModel(`relationship.relationshipModel.${relationshipName}.${targetRole}.labels`, roleLabels)
		) ?? ""
	);
}

/** Resolves a label from a document model field referenced by an elementRef. */
export function resolveElementRefLabel(
	documentModel: DocumentModel,
	elementRef: string,
	language: string
): string | undefined {
	try {
		const searchService = documentServiceFactory.getDocumentModelSearchService(documentModel);
		const path = searchService.getPathById(elementRef);

		if (!path) {
			return undefined;
		}

		const element = searchService.getByPath(path);

		if (element?.type === "Field" && element.label) {
			return pickLocalizedText(element.label as LocalizedModelText, language);
		}
	} catch (_error) {
		return undefined;
	}

	return undefined;
}

/**
 * Resolves the generic relationship label.
 *
 * @internal
 */
export function useResolveRelationshipLabel(uiModel: RelationshipUiModel): string {
	const { localizer } = React.useContext(LocalizerContext);
	const relationshipModel = useSelector(ModelSelectors.relationshipModel(uiModel.content.relationshipName));

	return React.useMemo(
		() => resolveRelationshipLabel(uiModel, relationshipModel, localizer),
		[uiModel, relationshipModel, localizer]
	);
}

/** Drops labels without text: the localizer would display an empty text instead of falling back. */
function withText(labels: readonly Labels[] | null | undefined): LocalizedModelText {
	return (labels ?? []).filter(
		(label): label is LocalizedText =>
			typeof label.locale === "string" && typeof label.text === "string" && label.text.length > 0
	);
}
