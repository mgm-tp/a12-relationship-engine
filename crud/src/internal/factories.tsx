// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Middleware } from "redux";
import { type SagaIterator } from "redux-saga";
import { call } from "typed-redux-saga";

import { type View } from "@com.mgmtp.a12.client/client-core";

import { CRUDOverviewView as OverviewCRUD } from "./components/overview-engine.js";
import { crudMiddlewareWithoutValidation } from "./middlewares.js";
import { createNewDocumentSaga, deleteRowSaga, selectRowSaga } from "./sagas.js";

export namespace CRUDFactories {
	/**
	 * Provides the application sagas necessary for the CRUD functionality.
	 */
	export function createSagas(): (() => SagaIterator<void>)[] {
		return [
			function* (): SagaIterator<void> {
				yield* call(createNewDocumentSaga);
			},
			function* (): SagaIterator<void> {
				yield* call(selectRowSaga);
			},
			function* (): SagaIterator<void> {
				yield* call(deleteRowSaga);
			}
		];
	}

	/**
	 * Provides the views (React components) to be used for the CRUD functionality.
	 */
	export function createCRUDRenderer(componentName: string): React.ComponentType<View> | undefined {
		return Views[componentName];
	}

	/**
	 * A middleware that provides the CRUD functionality for the Form Engine.
	 */
	export function createCRUDMiddleware(): Middleware {
		return crudMiddlewareWithoutValidation;
	}
}

const Views: { readonly [name: string]: React.ComponentType<View> } = {
	OverviewCRUD
};
