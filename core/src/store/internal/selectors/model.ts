// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Model selectors — resolve form, document, query, relationship and UI models from the activity's
 * static model configuration (the deployed model graph and the models it references). These reads
 * reflect the model definitions themselves, not any change made to a document during this session.
 * @experimental
 */
export * as ModelSelectors from "./model/index.js";
