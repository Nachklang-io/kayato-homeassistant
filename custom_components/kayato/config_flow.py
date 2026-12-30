"""Set up in the user interface."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import CONF_LIMIT, CONF_PLAYER, DOMAIN, MUSIC

PLAYER = selector.EntitySelector(selector.EntitySelectorConfig(integration=MUSIC, domain="media_player"))
LIMIT = selector.NumberSelector(selector.NumberSelectorConfig(min=10, max=100, step=5, unit_of_measurement="%"))


class KayatoFlow(ConfigFlow, domain=DOMAIN):
    """There is one stack in a house."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Asks for the player."""
        if not self.hass.config_entries.async_loaded_entries(MUSIC):
            return self.async_abort(reason="no_music_assistant")
        if user_input is not None:
            return self.async_create_entry(title="KAYATO", data={}, options=user_input)
        return self.async_show_form(step_id="user", data_schema=vol.Schema({vol.Required(CONF_PLAYER): PLAYER, vol.Required(CONF_LIMIT, default=60): LIMIT}))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """The volume limit can be changed later; the player is chosen on the card."""
        return KayatoOptions()


class KayatoOptions(OptionsFlow):
    """Options."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Asks for the limit."""
        if user_input is not None:
            return self.async_create_entry(data={**self.config_entry.options, **user_input})
        now = self.config_entry.options.get(CONF_LIMIT, 60)
        return self.async_show_form(step_id="init", data_schema=vol.Schema({vol.Required(CONF_LIMIT, default=now): LIMIT}))
