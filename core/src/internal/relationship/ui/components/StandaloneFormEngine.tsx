// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 *
 * This is a temporary solution to be used in FormEngineModal of Relationships.
 */

import React, { Component } from "react";
import { connect, Provider } from "react-redux";
import { applyMiddleware, createStore, type Middleware, type Store } from "redux";

import {
	createCombinedReducer,
	createEngineMiddlewares,
	createEngineStore,
	type EngineState,
	type FormModel,
	type DefaultDispatchProps,
	defaultMapDispatchToProps,
	defaultMapStateToProps,
	type DefaultOwnProps,
	type DefaultStateProps,
	FormEngineRenderer
} from "@com.mgmtp.a12.formengine/formengine-core";
import {
	type DocumentModel,
	type IGeneratedCodeAccessor
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { type Locale } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

// Attention: All of these props are for initialization only - changes are ignored!
/** @internal */
export interface FormEngineProps {
	readonly documentModel: DocumentModel;
	readonly formModel: FormModel;
	readonly validatorProvider: IGeneratedCodeAccessor;
	readonly state: {
		readonly document: object;
		readonly locale: Locale;
		readonly readonly?: boolean;
	};

	readonly additionalMiddlewares?: Middleware[];
}

function configureStore(initialState: EngineState, additionalMiddlewares?: Middleware[]) {
	const store = createStore(
		createCombinedReducer(initialState),
		applyMiddleware(...(additionalMiddlewares || []), ...createEngineMiddlewares())
	);
	return store;
}

const FormEngineConnected = connect<DefaultStateProps, DefaultDispatchProps, DefaultOwnProps, EngineState>(
	defaultMapStateToProps,
	defaultMapDispatchToProps
)(FormEngineRenderer);

/** @internal */
export class StandaloneFormEngine extends Component<FormEngineProps> {
	private store: Store<EngineState>;

	constructor(props: FormEngineProps) {
		super(props);

		this.store = configureStore(
			createEngineStore({
				locale: props.state.locale,
				data: { document: props.state.document },
				models: {
					formModel: props.formModel,
					documentModel: props.documentModel,
					validatorProvider: props.validatorProvider
				},
				ui: {
					readonly: props.state.readonly
				}
			}),
			props.additionalMiddlewares
		);
	}

	render(): React.ReactNode {
		return (
			<Provider store={this.store}>
				<FormEngineConnected />
			</Provider>
		);
	}
}
