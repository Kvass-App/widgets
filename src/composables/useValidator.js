import Validator from 'validatorjs'
import lang from 'validatorjs/src/lang.js'
import { ref } from 'vue'
import isMobilePhone from 'validator/lib/isMobilePhone'
import postcodes from '../../data/postcodes.json'

import nb from 'validatorjs/src/lang/nb_NO'
import en from 'validatorjs/src/lang/en'
import se from 'validatorjs/src/lang/se'
import da from 'validatorjs/src/lang/da'
import de from 'validatorjs/src/lang/de'
import fr from 'validatorjs/src/lang/fr'
import nl from 'validatorjs/src/lang/nl'

const langs = { nb, nn: nb, en, sv: se, da, de, fr, nl }

Object.keys(langs).forEach((key) => {
  lang._set(key, langs[key])
})

export default function useValidator(t, lang = 'nb') {
  Validator.useLang(lang)
  Validator.setMessages(lang, {
    ...Validator.getMessages(lang),
    required: t('requiredValidation'),
    required_if: t('requiredValidation'),
    required_unless: t('requiredValidation'),
    required_without: t('requiredValidation'),
    email: t('emailValidation'),
    url: t('urlValidation'),
    between: t('betweenValidation'),
  })

  // register custom validation
  Validator.register(
    'phone',
    function (value = '') {
      return isMobilePhone(value.toString().replace(/\s/g, ''))
    },
    t('phoneValidation'),
  )

  Validator.register(
    'postcode',
    function (value = '') {
      return /^\d{4}$/.test(value) && value in postcodes
    },
    t('postcodeValidation'),
  )

  const validator = ref(null)

  const isValid = ref(false)

  const placeholder = new Validator()

  const getRules = () => {
    return validator.value.rules
  }

  const getFields = () => {
    return Object.fromEntries(
      Object.keys(getRules() || {}).map((key) => {
        return [
          key,
          {
            rule: getRules()[key],
            valid: !validator.value.errors.get(key).length,
            error: validator.value.errors.first(key) || undefined,
          },
        ]
      }),
    )
  }

  function isFieldValid(field) {
    return !validator.value.errors.get(field).length
  }
  function getFieldError(field) {
    return validator.value.errors.first(field) || undefined
  }

  const onChange = (data, options) => {
    validator.value = options
    let validation

    try {
      validation = new Validator(data, getRules())
    } catch (err) {
      console.log('validtor error')
    }

    if (validator.value.labels) {
      validation.setAttributeNames(validator.value.labels)
    }

    const passes = () => {
      validator.value.errors = placeholder.errors
      validator.value.passes = true
      validator.value.fields = getFields()
      isValid.value = true
    }

    const fails = () => {
      validator.value.passes = false
      validator.value.errors = validation.errors
      validator.value.fields = getFields()
      isValid.value = false
    }

    validation.checkAsync(passes, fails)
  }

  return {
    validator,
    onChange,
    getFieldError,
    isFieldValid,
  }
}
