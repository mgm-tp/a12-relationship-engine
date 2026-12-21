// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { DocumentModel, DocumentServiceFactory, type FieldInstanceValue } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { type ValueConversion } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

/** @internal */
export interface Converter {
	formatValue(modelPath: ModelPath, value: FieldInstanceValue | object): string;
}

const documentServiceFactory = new DocumentServiceFactory();

/** @internal */
export function createConverter(conversion: ValueConversion, documentModel: DocumentModel): Converter {
	const dmSearchService = documentServiceFactory.getDocumentModelSearchService(documentModel);

	return {
		formatValue: (modelPath, value) => {
			const element = dmSearchService.getByPath(modelPath);

			if (element?.type === "Field" && isFieldInstanceValue(value)) {
				const fieldType = element.fieldType.type;

				if (isLocalizableFieldType(fieldType)) {
					throw new Error(`The element ${ModelPath.toString(modelPath)} should be formatted by a localizer`);
				}

				if (isFormattableFieldType(fieldType)) {
					const conversionConfig = DocumentModel.extractConversionConfig(
						element.fieldType,
						documentModel.content.modelConfig.timeZone,
						documentModel.content.modelInfo.baseYear
					);

					return (
						conversion.formatValue(value, {
							...conversionConfig,
							modelPath,
							modelId: documentModel.header.id
						}) ?? ""
					);
				}
			}

			throw new Error(`The element ${ModelPath.toString(modelPath)} is not a valid element to be formatted!`);
		}
	};
}

function isFieldInstanceValue(o: unknown): o is FieldInstanceValue {
	return (
		o === null ||
		typeof o === "string" ||
		typeof o === "number" ||
		typeof o === "boolean" ||
		o instanceof Date ||
		(Array.isArray(o) && o.every((i) => i instanceof Date))
	);
}

function isLocalizableFieldType(fieldType: string): boolean {
	return ["BooleanType", "ConfirmType", "EnumerationType"].includes(fieldType);
}

function isFormattableFieldType(fieldType: string): boolean {
	return [
		"NumberType",
		"DateType",
		"DateTimeType",
		"TimeType",
		"DateFragmentType",
		"DateRangeType",
		"StringType",
		"CustomFieldType"
	].includes(fieldType);
}
